import type { APIRoute } from 'astro';
import { db } from '../../../lib/db';

export const GET: APIRoute = ({ params }) => {
  const r = db.prepare('SELECT * FROM contratos WHERE id=?').get(params.id);
  if (!r) return new Response('Not found', { status: 404 });
  return new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json' } });
};

export const PUT: APIRoute = async ({ params, request }) => {
  const b = await request.json();
  db.prepare(`UPDATE contratos SET tipo=?, fecha_inicio=?, fecha_fin=?, monto=?, doc_url=?, notas=? WHERE id=?`).run(
    b.tipo, b.fecha_inicio ?? null, b.fecha_fin ?? null, b.monto ?? null, b.doc_url ?? null, b.notas ?? null, params.id
  );
  return new Response(null, { status: 204 });
};

export const DELETE: APIRoute = ({ params }) => {
  db.prepare('DELETE FROM contratos WHERE id=?').run(params.id);
  return new Response(null, { status: 204 });
};
