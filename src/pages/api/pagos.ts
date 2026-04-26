import type { APIRoute } from 'astro';
import { db } from '../../lib/db';

export const GET: APIRoute = ({ url }) => {
  const periodo = url.searchParams.get('periodo');
  const servicio_id = url.searchParams.get('servicio_id');
  const where: string[] = [];
  const args: any[] = [];
  if (periodo) { where.push('p.periodo = ?'); args.push(periodo); }
  if (servicio_id) { where.push('p.servicio_id = ?'); args.push(servicio_id); }
  const sql = `SELECT p.*, s.nombre as servicio_nombre, s.categoria, s.periodicidad, s.naturaleza
               FROM pagos p JOIN servicios s ON s.id = p.servicio_id
               ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY p.fecha_pago DESC`;
  const rows = db.prepare(sql).all(...args);
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};

export const POST: APIRoute = async ({ request }) => {
  const b = await request.json();
  const r = db
    .prepare(
      `INSERT INTO pagos (servicio_id, monto, fecha_pago, periodo, estado, folio, recibo_url, transfer_url, descripcion, notas)
       VALUES (?,?,?,?,?,?,?,?,?,?)`
    )
    .run(
      b.servicio_id,
      b.monto,
      b.fecha_pago,
      b.periodo,
      b.estado ?? 'pagado',
      b.folio ?? null,
      b.recibo_url ?? null,
      b.transfer_url ?? null,
      b.descripcion ?? null,
      b.notas ?? null
    );
  return new Response(JSON.stringify({ id: r.lastInsertRowid }), { status: 201 });
};
