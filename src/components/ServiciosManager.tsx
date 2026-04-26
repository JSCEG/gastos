import { useEffect, useState } from 'react';

type Servicio = {
  id: number;
  nombre: string;
  categoria: 'fijo' | 'variable';
  periodicidad: 'mensual' | 'bimestral' | 'anual' | 'eventual';
  proveedor: string | null;
  cuenta_ref: string | null;
  dia_corte: number | null;
  activo: number;
  monto_objetivo: number | null;
  naturaleza: 'gasto' | 'deuda_propia' | 'prestamo_otorgado';
  notas: string | null;
};

const empty: Partial<Servicio> = {
  nombre: '', categoria: 'fijo', periodicidad: 'mensual',
  proveedor: '', cuenta_ref: '', dia_corte: null, activo: 1,
  monto_objetivo: null, naturaleza: 'gasto', notas: '',
};

const natBadge: Record<string, string> = {
  deuda_propia: 'badge-coral',
  prestamo_otorgado: 'badge-violeta',
  gasto: 'badge-teal',
};
const natLabel: Record<string, string> = {
  deuda_propia: 'Deuda',
  prestamo_otorgado: 'Presté',
  gasto: 'Gasto',
};

function servIcon(nombre: string) {
  const n = nombre.toLowerCase();
  if (n.includes('gas')) return '🔥';
  if (n.includes('agua')) return '💧';
  if (n.includes('luz') || n.includes('cfe')) return '⚡';
  if (n.includes('internet')) return '🌐';
  if (n.includes('renta')) return '🏠';
  if (n.includes('klga')) return '💜';
  if (n.includes('jesús') || n.includes('jesus') || n.includes('préstamo')) return '🤝';
  if (n.includes('tenencia') || n.includes('carro')) return '🚗';
  if (n.includes('póliza') || n.includes('depósito')) return '📋';
  return '💸';
}

export default function ServiciosManager() {
  const [items, setItems] = useState<Servicio[]>([]);
  const [form, setForm] = useState<Partial<Servicio>>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [categoriaFiltro, setCategoriaFiltro] = useState<'todos' | Servicio['categoria']>('todos');
  const [naturalezaFiltro, setNaturalezaFiltro] = useState<'todos' | Servicio['naturaleza']>('todos');
  const [estadoFiltro, setEstadoFiltro] = useState<'todos' | 'activos' | 'inactivos'>('todos');
  const [pagina, setPagina] = useState(1);
  const pageSize = 8;

  const load = () => fetch('/api/servicios').then((r) => r.json()).then(setItems);
  useEffect(() => { load(); }, []);
  useEffect(() => { setPagina(1); }, [categoriaFiltro, naturalezaFiltro, estadoFiltro]);

  const save = async () => {
    if (!form.nombre) return alert('Falta nombre');
    const body = JSON.stringify(form);
    if (editing) await fetch(`/api/servicios/${editing}`, { method: 'PUT', body, headers: { 'Content-Type': 'application/json' } });
    else await fetch('/api/servicios', { method: 'POST', body, headers: { 'Content-Type': 'application/json' } });
    setForm(empty); setEditing(null); setShowForm(false); load();
  };
  const edit = (s: Servicio) => { setForm(s); setEditing(s.id); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const del = async (id: number) => {
    if (!confirm('¿Borrar servicio?')) return;
    const r = await fetch(`/api/servicios/${id}`, { method: 'DELETE' });
    if (!r.ok) alert('No se puede borrar (tiene pagos asociados).');
    load();
  };

  const filtered = items.filter((s) => {
    if (categoriaFiltro !== 'todos' && s.categoria !== categoriaFiltro) return false;
    if (naturalezaFiltro !== 'todos' && s.naturaleza !== naturalezaFiltro) return false;
    if (estadoFiltro === 'activos' && !s.activo) return false;
    if (estadoFiltro === 'inactivos' && !!s.activo) return false;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(pagina, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const categoriaCounts = {
    todos: items.length,
    fijo: items.filter((s) => s.categoria === 'fijo').length,
    variable: items.filter((s) => s.categoria === 'variable').length,
  };
  const naturalezaCounts = {
    todos: items.length,
    gasto: items.filter((s) => s.naturaleza === 'gasto').length,
    deuda_propia: items.filter((s) => s.naturaleza === 'deuda_propia').length,
    prestamo_otorgado: items.filter((s) => s.naturaleza === 'prestamo_otorgado').length,
  };
  const estadoCounts = {
    todos: items.length,
    activos: items.filter((s) => !!s.activo).length,
    inactivos: items.filter((s) => !s.activo).length,
  };

  return (
    <div className="space-y-5">
      {!showForm && (
        <button onClick={() => setShowForm(true)} className="btn btn-teal">+ Nuevo servicio</button>
      )}

      {showForm && (
        <div className="card p-5 space-y-4">
          <h3 className="font-display font-bold text-base">{editing ? 'Editar' : 'Nuevo'} servicio</h3>

          <div>
            <label className="field-label">Nombre</label>
            <input className="input" value={form.nombre ?? ''} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Naturaleza</label>
              <select className="select" value={form.naturaleza} onChange={(e) => setForm({ ...form, naturaleza: e.target.value as any })}>
                <option value="gasto">Gasto</option>
                <option value="deuda_propia">Mi deuda</option>
                <option value="prestamo_otorgado">Presté</option>
              </select>
            </div>
            <div>
              <label className="field-label">Categoría</label>
              <select className="select" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value as any })}>
                <option value="fijo">Fijo</option>
                <option value="variable">Variable</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Periodicidad</label>
              <select className="select" value={form.periodicidad} onChange={(e) => setForm({ ...form, periodicidad: e.target.value as any })}>
                <option value="mensual">Mensual</option>
                <option value="bimestral">Bimestral</option>
                <option value="anual">Anual</option>
                <option value="eventual">Eventual</option>
              </select>
            </div>
            <div>
              <label className="field-label">Día corte</label>
              <input type="number" className="input" value={form.dia_corte ?? ''} onChange={(e) => setForm({ ...form, dia_corte: e.target.value ? +e.target.value : null })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Proveedor</label>
              <input className="input" value={form.proveedor ?? ''} onChange={(e) => setForm({ ...form, proveedor: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Cuenta/Ref</label>
              <input className="input" value={form.cuenta_ref ?? ''} onChange={(e) => setForm({ ...form, cuenta_ref: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="field-label">Monto objetivo (deudas)</label>
            <input type="number" step="0.01" className="input" value={form.monto_objetivo ?? ''} onChange={(e) => setForm({ ...form, monto_objetivo: e.target.value ? +e.target.value : null })} />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-[var(--color-teal)]" checked={!!form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked ? 1 : 0 })} />
            <span>Activo</span>
          </label>

          <div>
            <label className="field-label">Notas</label>
            <textarea className="textarea" rows={2} value={form.notas ?? ''} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
          </div>

          <div className="flex gap-2">
            <button onClick={save} className="btn btn-teal flex-1">{editing ? 'Guardar' : 'Crear'}</button>
            <button onClick={() => { setShowForm(false); setEditing(null); setForm(empty); }} className="btn btn-soft">Cancelar</button>
          </div>
        </div>
      )}

      <section className="card p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <div className="field-label">Categoría</div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setCategoriaFiltro('todos')} className={`chip ${categoriaFiltro === 'todos' ? 'chip-active' : ''}`}>Todos ({categoriaCounts.todos})</button>
              <button onClick={() => setCategoriaFiltro('fijo')} className={`chip ${categoriaFiltro === 'fijo' ? 'chip-active' : ''}`}>Fijos ({categoriaCounts.fijo})</button>
              <button onClick={() => setCategoriaFiltro('variable')} className={`chip ${categoriaFiltro === 'variable' ? 'chip-active' : ''}`}>Variables ({categoriaCounts.variable})</button>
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
          <div>
            <div className="field-label">Estado</div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setEstadoFiltro('todos')} className={`chip ${estadoFiltro === 'todos' ? 'chip-active' : ''}`}>Todos ({estadoCounts.todos})</button>
              <button onClick={() => setEstadoFiltro('activos')} className={`chip ${estadoFiltro === 'activos' ? 'chip-active' : ''}`}>Activos ({estadoCounts.activos})</button>
              <button onClick={() => setEstadoFiltro('inactivos')} className={`chip ${estadoFiltro === 'inactivos' ? 'chip-active' : ''}`}>Inactivos ({estadoCounts.inactivos})</button>
            </div>
          </div>
        </div>

        <div className="text-sm text-[var(--color-humo)]">
          Mostrando {paged.length} de {filtered.length} servicios filtrados.
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {paged.map((s) => (
          <article key={s.id} className={`card p-4 flex items-center gap-3 ${s.activo ? '' : 'opacity-50'}`}>
            <span className="icon-tile shrink-0 text-xl">{servIcon(s.nombre)}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <a href={`/servicios/${s.id}`} className="font-display font-bold hover:text-[var(--color-teal)] truncate">{s.nombre}</a>
                <span className={`badge ${natBadge[s.naturaleza]}`}>{natLabel[s.naturaleza]}</span>
              </div>
              <div className="text-[11px] text-[var(--color-humo)] mt-0.5">
                {s.categoria} · {s.periodicidad}{s.proveedor ? ` · ${s.proveedor}` : ''}
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <button onClick={() => edit(s)} className="btn btn-soft btn-sm">Editar</button>
              <button onClick={() => del(s.id)} className="btn btn-danger btn-sm">Borrar</button>
            </div>
          </article>
        ))}
        {filtered.length === 0 && <p className="text-[var(--color-humo)] text-sm md:col-span-2 text-center py-8">Sin servicios con ese filtro.</p>}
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
