import type { APIRoute } from 'astro';
import { db } from '../../../lib/db';

export const GET: APIRoute = ({ params }) => {
  const row = db.prepare('SELECT * FROM pagos WHERE id=?').get(params.id);
  if (!row) return new Response('Not found', { status: 404 });
  return new Response(JSON.stringify(row), { headers: { 'Content-Type': 'application/json' } });
};

export const PUT: APIRoute = async ({ params, request }) => {
  const b = await request.json();
  db.prepare(
    `UPDATE pagos SET servicio_id=?, monto=?, fecha_pago=?, periodo=?, estado=?, folio=?, recibo_url=?, transfer_url=?, descripcion=?, notas=? WHERE id=?`
  ).run(
    b.servicio_id,
    b.monto,
    b.fecha_pago,
    b.periodo,
    b.estado ?? 'pagado',
    b.folio ?? null,
    b.recibo_url ?? null,
    b.transfer_url ?? null,
    b.descripcion ?? null,
    b.notas ?? null,
    params.id
  );
  return new Response(null, { status: 204 });
};

export const DELETE: APIRoute = ({ params }) => {
  db.prepare('DELETE FROM pagos WHERE id=?').run(params.id);
  return new Response(null, { status: 204 });
};
