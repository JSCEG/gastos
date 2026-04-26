import type { APIRoute } from 'astro';
import { db } from '../../../lib/db';

export const GET: APIRoute = ({ params }) => {
  const row = db.prepare('SELECT * FROM servicios WHERE id=?').get(params.id);
  if (!row) return new Response('Not found', { status: 404 });
  return new Response(JSON.stringify(row), { headers: { 'Content-Type': 'application/json' } });
};

export const PUT: APIRoute = async ({ params, request }) => {
  const b = await request.json();
  db.prepare(
    `UPDATE servicios SET nombre=?, categoria=?, periodicidad=?, proveedor=?, cuenta_ref=?, dia_corte=?, activo=?, monto_objetivo=?, naturaleza=?, notas=? WHERE id=?`
  ).run(
    b.nombre,
    b.categoria,
    b.periodicidad,
    b.proveedor ?? null,
    b.cuenta_ref ?? null,
    b.dia_corte ?? null,
    b.activo ?? 1,
    b.monto_objetivo ?? null,
    b.naturaleza ?? 'gasto',
    b.notas ?? null,
    params.id
  );
  return new Response(null, { status: 204 });
};

export const DELETE: APIRoute = ({ params }) => {
  try {
    db.prepare('DELETE FROM servicios WHERE id=?').run(params.id);
    return new Response(null, { status: 204 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 409 });
  }
};
