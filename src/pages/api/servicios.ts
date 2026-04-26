import type { APIRoute } from 'astro';
import { db } from '../../lib/db';

export const GET: APIRoute = () => {
  const rows = db.prepare('SELECT * FROM servicios ORDER BY activo DESC, nombre').all();
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};

export const POST: APIRoute = async ({ request }) => {
  const b = await request.json();
  const r = db
    .prepare(
      `INSERT INTO servicios (nombre, categoria, periodicidad, proveedor, cuenta_ref, dia_corte, activo, monto_objetivo, naturaleza, notas)
       VALUES (?,?,?,?,?,?,?,?,?,?)`
    )
    .run(
      b.nombre,
      b.categoria,
      b.periodicidad,
      b.proveedor ?? null,
      b.cuenta_ref ?? null,
      b.dia_corte ?? null,
      b.activo ?? 1,
      b.monto_objetivo ?? null,
      b.naturaleza ?? 'gasto',
      b.notas ?? null
    );
  return new Response(JSON.stringify({ id: r.lastInsertRowid }), { status: 201 });
};
