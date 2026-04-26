import type { APIRoute } from 'astro';
import { db } from '../../lib/db';

export const GET: APIRoute = () => {
  const rows = db.prepare('SELECT * FROM contratos ORDER BY fecha_inicio DESC').all();
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};

export const POST: APIRoute = async ({ request }) => {
  const b = await request.json();
  const r = db.prepare(`INSERT INTO contratos (tipo, fecha_inicio, fecha_fin, monto, doc_url, notas) VALUES (?,?,?,?,?,?)`).run(
    b.tipo, b.fecha_inicio ?? null, b.fecha_fin ?? null, b.monto ?? null, b.doc_url ?? null, b.notas ?? null
  );
  return new Response(JSON.stringify({ id: r.lastInsertRowid }), { status: 201 });
};
