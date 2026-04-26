// Importa historico hardcoded del MD original (antes de Sync).
import Database from 'better-sqlite3';
import path from 'node:path';

const db = new Database(path.resolve('data/gastos.db'));
db.pragma('foreign_keys = ON');

const HIST = [
  { servicio: 'Gas',   monto: 168.33, fecha: '2026-01-22', recibo: 'https://photos.app.goo.gl/2dzkbdkhQCp1d2FZ7', transfer: 'https://photos.app.goo.gl/pxHumishTuWrEWLf8', desc: 'Gas Enero' },
  { servicio: 'Agua',  monto: 102.00, fecha: '2026-01-24', recibo: 'https://photos.app.goo.gl/q23iAid6EZbVki3t6', transfer: 'https://drive.google.com/file/d/10N6wldFtxWSusZ4UbpQsdX-RLttIf0Q6/view?usp=sharing', desc: 'Agua Enero', notas: 'Pago marcado no exitoso, recibo entregado mismo día.' },
  { servicio: 'Gas',   monto: 209.33, fecha: '2026-02-24', recibo: 'https://photos.app.goo.gl/RtrdHdMLzTPNwTvo9', transfer: 'https://photos.app.goo.gl/8c8ZcavensqmcYgYA', desc: 'Gas Febrero' },
  { servicio: 'Gas',   monto: 261.33, fecha: '2026-03-19', recibo: 'https://photos.app.goo.gl/KQioENRFcGJ4eg7g9', transfer: 'https://photos.app.goo.gl/qZ4Ev6Me21oJApVeA', desc: 'Gas Marzo' },
  { servicio: 'Agua',  monto: 106.00, fecha: '2026-03-19', recibo: 'https://photos.app.goo.gl/qZ4Ev6Me21oJApVeA', transfer: 'https://photos.app.goo.gl/qZ4Ev6Me21oJApVeA', desc: 'Agua 2do bimestre' },
];

const getServicio = db.prepare('SELECT id FROM servicios WHERE nombre=?');
const dup = db.prepare(`SELECT id FROM pagos WHERE servicio_id=? AND fecha_pago=? AND monto=?`);
const ins = db.prepare(`INSERT INTO pagos (servicio_id, monto, fecha_pago, periodo, estado, recibo_url, transfer_url, descripcion, notas) VALUES (?,?,?,?,?,?,?,?,?)`);

let added = 0, skipped = 0;
for (const h of HIST) {
  const s = getServicio.get(h.servicio);
  if (!s) { console.warn('no servicio:', h.servicio); skipped++; continue; }
  if (dup.get(s.id, h.fecha, h.monto)) { skipped++; continue; }
  ins.run(s.id, h.monto, h.fecha, h.fecha.slice(0,7), 'pagado', h.recibo, h.transfer, h.desc, h.notas ?? null);
  added++;
  console.log(`+ ${h.fecha} ${h.servicio} $${h.monto}`);
}
console.log(`\nAgregados: ${added} | Saltados (dup): ${skipped}`);
