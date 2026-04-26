import { useEffect, useState } from 'react';
import { resolvePreview } from '../lib/preview';

type Pago = {
  id: number;
  servicio_id: number;
  servicio_nombre?: string;
  naturaleza?: 'gasto' | 'deuda_propia' | 'prestamo_otorgado';
  monto: number;
  fecha_pago: string;
  periodo: string;
  estado: 'pagado' | 'pendiente' | 'rechazado';
  folio: string | null;
  recibo_url: string | null;
  transfer_url: string | null;
  descripcion: string | null;
  notas: string | null;
};

type Servicio = { id: number; nombre: string; categoria: string; naturaleza?: string };

const today = () => new Date().toISOString().slice(0, 10);
const mesActual = () => new Date().toISOString().slice(0, 7);

const empty: Partial<Pago> = {
  servicio_id: undefined, monto: 0, fecha_pago: today(), periodo: mesActual(),
  estado: 'pagado', folio: '', recibo_url: '', transfer_url: '', descripcion: '', notas: '',
};

async function uploadFile(f: File): Promise<string> {
  const fd = new FormData(); fd.append('file', f);
  const r = await fetch('/api/upload', { method: 'POST', body: fd });
  return (await r.json()).tag;
}

const fmt = (n: number) => '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const naturalezaBadge = (n?: string) => {
  if (n === 'deuda_propia') return { label: 'Deuda', cls: 'badge-coral' };
  if (n === 'prestamo_otorgado') return { label: 'Presté', cls: 'badge-violeta' };
  return null;
};

const estadoBadge = (e: string) => {
  if (e === 'pagado') return 'badge-teal';
  if (e === 'pendiente') return 'badge-coral';
  return 'badge-humo';
};

export default function PagosManager() {
  const [pagos, setPagos] = useState<Pago[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [form, setForm] = useState<Partial<Pago>>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [filtro, setFiltro] = useState({ periodo: '', servicio_id: '' });
  const [estadoFiltro, setEstadoFiltro] = useState<'todos' | Pago['estado']>('todos');
  const [naturalezaFiltro, setNaturalezaFiltro] = useState<'todos' | NonNullable<Pago['naturaleza']>>('todos');
  const [showForm, setShowForm] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [pagina, setPagina] = useState(1);
  const pageSize = 8;

  const load = () => {
    const qs = new URLSearchParams();
    if (filtro.periodo) qs.set('periodo', filtro.periodo);
    if (filtro.servicio_id) qs.set('servicio_id', filtro.servicio_id);
    fetch('/api/pagos?' + qs).then((r) => r.json()).then(setPagos);
  };
  useEffect(() => { fetch('/api/servicios').then((r) => r.json()).then(setServicios); }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const servicioParam = params.get('servicio') || '';
    if (servicioParam) setFiltro((prev) => ({ ...prev, servicio_id: servicioParam }));
  }, []);
  useEffect(() => { load(); }, [filtro]);
  useEffect(() => { setPagina(1); }, [filtro, estadoFiltro, naturalezaFiltro]);

  const save = async () => {
    if (!form.servicio_id) return alert('Selecciona servicio');
    const body = JSON.stringify(form);
    if (editing) await fetch(`/api/pagos/${editing}`, { method: 'PUT', body, headers: { 'Content-Type': 'application/json' } });
    else await fetch('/api/pagos', { method: 'POST', body, headers: { 'Content-Type': 'application/json' } });
    setForm(empty); setEditing(null); setShowForm(false); load();
  };
  const edit = (p: Pago) => { setForm(p); setEditing(p.id); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const del = async (id: number) => { if (!confirm('¿Borrar pago?')) return; await fetch(`/api/pagos/${id}`, { method: 'DELETE' }); load(); };
  const onUpload = async (key: 'recibo_url' | 'transfer_url', f: File | null) => {
    if (!f) return; const tag = await uploadFile(f); setForm((s) => ({ ...s, [key]: tag }));
  };
  const sync = async () => {
    setSyncing(true);
    const r = await fetch('/api/sync-md', { method: 'POST' });
    const j = await r.json();
    setSyncing(false);
    alert(`MD sync ✓\nFijos: ${j.fijos}\nVariables: ${j.variables}\nContratos: ${j.contratos}`);
  };

  const filtered = pagos.filter((p) => {
    if (estadoFiltro !== 'todos' && p.estado !== estadoFiltro) return false;
    if (naturalezaFiltro !== 'todos' && p.naturaleza !== naturalezaFiltro) return false;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(pagina, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const estadoCounts = {
    todos: pagos.length,
    pagado: pagos.filter((p) => p.estado === 'pagado').length,
    pendiente: pagos.filter((p) => p.estado === 'pendiente').length,
    rechazado: pagos.filter((p) => p.estado === 'rechazado').length,
  };
  const naturalezaCounts = {
    todos: pagos.length,
    gasto: pagos.filter((p) => p.naturaleza === 'gasto').length,
    deuda_propia: pagos.filter((p) => p.naturaleza === 'deuda_propia').length,
    prestamo_otorgado: pagos.filter((p) => p.naturaleza === 'prestamo_otorgado').length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => { setShowForm(!showForm); if (showForm) { setEditing(null); setForm(empty); } }} className="btn btn-teal flex-1 md:flex-initial">
          {showForm ? '× Cerrar' : '+ Nuevo pago'}
        </button>
        <button onClick={sync} disabled={syncing} className="btn btn-noche">{syncing ? '...' : 'Sync MD'}</button>
      </div>

      {showForm && (
        <div className="card p-5 space-y-4">
          <h3 className="font-display font-bold text-base">{editing ? 'Editar' : 'Nuevo'} pago</h3>

          <div>
            <label className="field-label">Servicio</label>
            <select className="select" value={form.servicio_id ?? ''} onChange={(e) => setForm({ ...form, servicio_id: +e.target.value })}>
              <option value="">— Selecciona —</option>
              {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}{s.naturaleza === 'prestamo_otorgado' ? ' (presté)' : s.naturaleza === 'deuda_propia' ? ' (deuda)' : ''}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Monto</label>
              <input type="number" step="0.01" className="input" value={form.monto ?? 0} onChange={(e) => setForm({ ...form, monto: +e.target.value })} />
            </div>
            <div>
              <label className="field-label">Fecha</label>
              <input type="date" className="input" value={form.fecha_pago ?? ''} onChange={(e) => setForm({ ...form, fecha_pago: e.target.value, periodo: e.target.value.slice(0,7) })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Periodo</label>
              <input className="input" placeholder="YYYY-MM" value={form.periodo ?? ''} onChange={(e) => setForm({ ...form, periodo: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Estado</label>
              <select className="select" value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value as any })}>
                <option value="pagado">Pagado</option>
                <option value="pendiente">Pendiente</option>
                <option value="rechazado">Rechazado</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">Folio</label>
            <input className="input" placeholder="Opcional" value={form.folio ?? ''} onChange={(e) => setForm({ ...form, folio: e.target.value })} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="field-label">Recibo</label>
              <input className="input" placeholder="URL o tag [IMG:...]" value={form.recibo_url ?? ''} onChange={(e) => setForm({ ...form, recibo_url: e.target.value })} />
              <input type="file" accept="image/*,.pdf" className="input-file" onChange={(e) => onUpload('recibo_url', e.target.files?.[0] ?? null)} />
            </div>
            <div>
              <label className="field-label">Transferencia</label>
              <input className="input" placeholder="URL o tag" value={form.transfer_url ?? ''} onChange={(e) => setForm({ ...form, transfer_url: e.target.value })} />
              <input type="file" accept="image/*,.pdf" className="input-file" onChange={(e) => onUpload('transfer_url', e.target.files?.[0] ?? null)} />
            </div>
          </div>

          <div>
            <label className="field-label">Descripción</label>
            <input className="input" value={form.descripcion ?? ''} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
          </div>
          <div>
            <label className="field-label">Notas</label>
            <textarea className="textarea" rows={2} value={form.notas ?? ''} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={save} className="btn btn-teal flex-1">{editing ? 'Guardar' : 'Crear'}</button>
            <button onClick={() => { setShowForm(false); setEditing(null); setForm(empty); }} className="btn btn-soft">Cancelar</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="field-label">Periodo</label>
          <input className="input" placeholder="YYYY-MM" value={filtro.periodo} onChange={(e) => setFiltro({ ...filtro, periodo: e.target.value })} />
        </div>
        <div>
          <label className="field-label">Servicio</label>
          <select className="select" value={filtro.servicio_id} onChange={(e) => setFiltro({ ...filtro, servicio_id: e.target.value })}>
            <option value="">Todos</option>
            {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </div>
      </div>

      <section className="card p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <div className="field-label">Estado</div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setEstadoFiltro('todos')} className={`chip ${estadoFiltro === 'todos' ? 'chip-active' : ''}`}>Todos ({estadoCounts.todos})</button>
              <button onClick={() => setEstadoFiltro('pagado')} className={`chip ${estadoFiltro === 'pagado' ? 'chip-active' : ''}`}>Pagados ({estadoCounts.pagado})</button>
              <button onClick={() => setEstadoFiltro('pendiente')} className={`chip ${estadoFiltro === 'pendiente' ? 'chip-active' : ''}`}>Pendientes ({estadoCounts.pendiente})</button>
              <button onClick={() => setEstadoFiltro('rechazado')} className={`chip ${estadoFiltro === 'rechazado' ? 'chip-active' : ''}`}>Rechazados ({estadoCounts.rechazado})</button>
            </div>
          </div>
          <div>
            <div className="field-label">Naturaleza</div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setNaturalezaFiltro('todos')} className={`chip ${naturalezaFiltro === 'todos' ? 'chip-active' : ''}`}>Todos ({naturalezaCounts.todos})</button>
              <button onClick={() => setNaturalezaFiltro('gasto')} className={`chip ${naturalezaFiltro === 'gasto' ? 'chip-active' : ''}`}>Gasto ({naturalezaCounts.gasto})</button>
              <button onClick={() => setNaturalezaFiltro('deuda_propia')} className={`chip ${naturalezaFiltro === 'deuda_propia' ? 'chip-active' : ''}`}>Deuda ({naturalezaCounts.deuda_propia})</button>
              <button onClick={() => setNaturalezaFiltro('prestamo_otorgado')} className={`chip ${naturalezaFiltro === 'prestamo_otorgado' ? 'chip-active' : ''}`}>Presté ({naturalezaCounts.prestamo_otorgado})</button>
            </div>
          </div>
        </div>

        <div className="text-sm text-[var(--color-humo)]">
          Mostrando {paged.length} de {filtered.length} pagos filtrados.
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {paged.map((p) => {
          const recibo = resolvePreview(p.recibo_url);
          const transfer = resolvePreview(p.transfer_url);
          const badge = naturalezaBadge(p.naturaleza);
          return (
            <article key={p.id} className="card overflow-hidden">
              <header className="px-4 py-3 border-b border-[var(--color-claro)] flex justify-between items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-display font-bold truncate">{p.servicio_nombre}</h4>
                    {badge && <span className={`badge ${badge.cls}`}>{badge.label}</span>}
                  </div>
                  <p className="text-[11px] text-[var(--color-humo)] mt-0.5">{p.fecha_pago} · {p.periodo}</p>
                  {p.descripcion && <p className="text-xs mt-1.5">{p.descripcion}</p>}
                </div>
                <div className="text-right">
                  <div className="font-display font-bold text-base">{fmt(p.monto)}</div>
                  <span className={`badge ${estadoBadge(p.estado)} mt-1`}>{p.estado}</span>
                </div>
              </header>
              <div className="grid grid-cols-2 gap-2 p-3">
                <PreviewBox p={recibo} label="Recibo" />
                <PreviewBox p={transfer} label="Transfer" />
              </div>
              <div className="px-3 pb-3 flex gap-2">
                <button onClick={() => edit(p)} className="btn btn-soft btn-sm flex-1">Editar</button>
                <button onClick={() => del(p.id)} className="btn btn-danger btn-sm">Borrar</button>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && <p className="text-[var(--color-humo)] text-sm md:col-span-2 text-center py-8">Sin pagos con ese filtro.</p>}
      </div>

      {filtered.length > pageSize && (
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-[var(--color-humo)]">
            Página {safePage} de {totalPages}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={safePage === 1} className="btn btn-soft btn-sm disabled:opacity-50 disabled:cursor-not-allowed">Anterior</button>
            <button onClick={() => setPagina((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} className="btn btn-soft btn-sm disabled:opacity-50 disabled:cursor-not-allowed">Siguiente</button>
          </div>
        </div>
      )}
    </div>
  );
}

function PreviewBox({ p, label }: { p: ReturnType<typeof resolvePreview>; label: string }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-wider text-[var(--color-humo)] font-semibold mb-1">{label}</div>
      {p.kind === 'image' && <a href={p.href!} target="_blank" rel="noreferrer"><img src={p.src!} className="w-full h-24 object-cover rounded-xl border border-[var(--color-claro)] hover:opacity-80" loading="lazy" /></a>}
      {p.kind === 'pdf' && (
        <div className="space-y-2">
          <iframe
            src={p.src!}
            title={`${label}-${p.label}`}
            className="w-full h-40 rounded-xl border border-[var(--color-claro)] bg-white"
          />
          <a href={p.href!} target="_blank" rel="noreferrer" className="btn btn-soft btn-sm w-full">
            Abrir PDF
          </a>
        </div>
      )}
      {p.kind === 'external' && (
        <div className="block rounded-xl p-3 text-xs" style={{ background: 'var(--color-violeta-soft)', color: '#4338CA' }}>
          <div className="h-24 flex items-center justify-center gap-2 text-center">
            <span className="text-xl">🔗</span>
            <div>
              <div className="font-semibold">Sin preview</div>
              <div>Abrir en {p.label}</div>
            </div>
          </div>
          <a href={p.href!} className="btn btn-violeta btn-sm w-full mt-2">
            Abrir enlace
          </a>
        </div>
      )}
      {p.kind === 'none' && <div className="rounded-xl h-24 flex items-center justify-center text-xs text-[var(--color-humo)] border border-dashed border-[var(--color-claro)] bg-[var(--color-hielo)]">vacío</div>}
    </div>
  );
}
