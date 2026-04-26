import { useEffect, useState } from 'react';
import { resolvePreview } from '../lib/preview';

type Contrato = {
  id: number;
  tipo: string;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  monto: number | null;
  doc_url: string | null;
  notas: string | null;
};

const empty: Partial<Contrato> = { tipo: '', fecha_inicio: '', fecha_fin: '', monto: null, doc_url: '', notas: '' };

async function uploadFile(f: File): Promise<string> {
  const fd = new FormData(); fd.append('file', f);
  const r = await fetch('/api/upload', { method: 'POST', body: fd });
  return (await r.json()).tag;
}

const fmt = (n: number | null) => n == null ? '—' : '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export default function ContratosManager() {
  const [items, setItems] = useState<Contrato[]>([]);
  const [form, setForm] = useState<Partial<Contrato>>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = () => fetch('/api/contratos').then((r) => r.json()).then(setItems);
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.tipo) return alert('Falta tipo');
    const body = JSON.stringify(form);
    if (editing) await fetch(`/api/contratos/${editing}`, { method: 'PUT', body, headers: { 'Content-Type': 'application/json' } });
    else await fetch('/api/contratos', { method: 'POST', body, headers: { 'Content-Type': 'application/json' } });
    setForm(empty); setEditing(null); setShowForm(false); load();
  };
  const edit = (c: Contrato) => { setForm(c); setEditing(c.id); setShowForm(true); window.scrollTo(0, 0); };
  const del = async (id: number) => { if (!confirm('¿Borrar?')) return; await fetch(`/api/contratos/${id}`, { method: 'DELETE' }); load(); };

  return (
    <div className="space-y-5">
      {!showForm && (
        <button onClick={() => setShowForm(true)} className="btn btn-teal">+ Nuevo contrato</button>
      )}

      {showForm && (
        <div className="card p-5 space-y-4">
          <h3 className="font-display font-bold text-base">{editing ? 'Editar' : 'Nuevo'} contrato</h3>

          <div>
            <label className="field-label">Tipo</label>
            <input className="input" placeholder="Ej. Arrendamiento 2026" value={form.tipo ?? ''} onChange={(e) => setForm({ ...form, tipo: e.target.value })} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="field-label">Fecha inicio</label>
              <input type="date" className="input" value={form.fecha_inicio ?? ''} onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Fecha fin</label>
              <input type="date" className="input" value={form.fecha_fin ?? ''} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="field-label">Monto</label>
            <input type="number" step="0.01" className="input" placeholder="0.00" value={form.monto ?? ''} onChange={(e) => setForm({ ...form, monto: e.target.value ? +e.target.value : null })} />
          </div>

          <div>
            <label className="field-label">Documento</label>
            <input className="input" placeholder="URL directa, tag [IMG:...] o sube archivo" value={form.doc_url ?? ''} onChange={(e) => setForm({ ...form, doc_url: e.target.value })} />
            <input type="file" accept="image/*,.pdf" className="input-file" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return;
              const tag = await uploadFile(f); setForm((s) => ({ ...s, doc_url: tag }));
            }} />
            <p className="text-xs text-[var(--color-humo)] mt-2">
              Las vistas previas solo aparecen con archivos subidos o URLs directas de imagen/PDF. Enlaces de Google Photos/Drive se abren como vínculo externo.
            </p>
          </div>

          <div>
            <label className="field-label">Notas</label>
            <textarea className="textarea" rows={3} placeholder="Notas del contrato" value={form.notas ?? ''} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={save} className="btn btn-teal flex-1">{editing ? 'Guardar' : 'Crear'}</button>
            <button onClick={() => { setShowForm(false); setEditing(null); setForm(empty); }} className="btn btn-soft">Cancelar</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((c) => {
          const prev = resolvePreview(c.doc_url);
          return (
            <article key={c.id} className="card overflow-hidden">
              <header className="px-4 py-3 border-b border-[var(--color-claro)] flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <h4 className="font-display font-bold truncate">{c.tipo}</h4>
                  <p className="text-[11px] text-[var(--color-humo)]">{c.fecha_inicio ?? '—'} {c.fecha_fin && `→ ${c.fecha_fin}`}</p>
                </div>
                <span className="font-display text-sm font-bold whitespace-nowrap">{fmt(c.monto)}</span>
              </header>
              {c.notas && <p className="px-4 py-2 text-xs text-[var(--color-humo)]">{c.notas}</p>}
              <div className="p-3">
                {prev.kind === 'image' && <a href={prev.href!} target="_blank" rel="noreferrer"><img src={prev.src!} className="w-full h-32 object-cover rounded-xl border border-[var(--color-claro)] hover:opacity-80" loading="lazy" /></a>}
                {prev.kind === 'pdf' && (
                  <div className="space-y-2">
                    <iframe
                      src={prev.src!}
                      title={c.tipo}
                      className="w-full h-72 rounded-xl border border-[var(--color-claro)] bg-white"
                    />
                    <a href={prev.href!} target="_blank" rel="noreferrer" className="btn btn-soft btn-sm w-full">
                      Abrir PDF
                    </a>
                  </div>
                )}
                {prev.kind === 'external' && (
                  <div className="rounded-xl p-3 text-xs" style={{ background: 'var(--color-violeta-soft)', color: '#4338CA' }}>
                    <div className="flex items-center justify-center gap-2 text-center min-h-20">
                      <span className="text-2xl">🔗</span>
                      <div>
                        <div className="font-semibold">Sin preview embebida</div>
                        <div>Abrir en {prev.label}</div>
                      </div>
                    </div>
                    <a href={prev.href!} className="btn btn-violeta btn-sm w-full mt-3">
                      Abrir enlace
                    </a>
                  </div>
                )}
                {prev.kind === 'none' && <div className="rounded-xl h-20 flex items-center justify-center text-xs text-[var(--color-humo)] border border-dashed border-[var(--color-claro)] bg-[var(--color-hielo)]">sin documento</div>}
              </div>
              <div className="px-3 pb-3 flex gap-2">
                <button onClick={() => edit(c)} className="btn btn-soft btn-sm flex-1">Editar</button>
                <button onClick={() => del(c.id)} className="btn btn-danger btn-sm">Borrar</button>
              </div>
            </article>
          );
        })}
        {items.length === 0 && <p className="text-[var(--color-humo)] text-sm">Sin contratos.</p>}
      </div>
    </div>
  );
}
