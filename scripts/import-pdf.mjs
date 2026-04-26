// Importa contratos + variables extraidos del PDF mar/2026.
import Database from 'better-sqlite3';
import path from 'node:path';

const db = new Database(path.resolve('data/gastos.db'));
db.pragma('foreign_keys = ON');

// 1) Borrar KLGA test (Cloudflare URL, 2026-04-26) si existe
const klgaSrv = db.prepare(`SELECT id FROM servicios WHERE nombre='KLGA'`).get();
if (klgaSrv) {
  const del = db.prepare(`DELETE FROM pagos WHERE servicio_id=? AND fecha_pago='2026-04-26' AND recibo_url LIKE '%cloudflare%'`).run(klgaSrv.id);
  if (del.changes) console.log(`- borrado KLGA test (${del.changes})`);
}

// 2) Servicios extra: Préstamo Jesús, Tenencia Carro
function ensureSrv(nombre, categoria, periodicidad, proveedor, monto_objetivo) {
  let r = db.prepare('SELECT id FROM servicios WHERE nombre=?').get(nombre);
  if (!r) {
    const ins = db.prepare(`INSERT INTO servicios (nombre, categoria, periodicidad, proveedor, monto_objetivo) VALUES (?,?,?,?,?)`).run(nombre, categoria, periodicidad, proveedor ?? null, monto_objetivo ?? null);
    r = { id: ins.lastInsertRowid };
    console.log(`+ servicio: ${nombre}`);
  }
  return r.id;
}

const idRenta = ensureSrv('Renta', 'fijo', 'mensual', 'Arrendador', null);
const idPoliza = ensureSrv('Póliza Arrendamiento', 'fijo', 'eventual', 'Arrendador', null);
const idDeposito = ensureSrv('Depósito Garantía', 'fijo', 'eventual', 'Arrendador', null);
const idJesus = ensureSrv('Préstamo Jesús', 'variable', 'eventual', 'Personal', null);
const idTenencia = ensureSrv('Tenencia Carro', 'variable', 'anual', 'Gobierno', null);
const idKLGA = klgaSrv?.id ?? ensureSrv('KLGA', 'fijo', 'eventual', 'Personal', 15000);

// 3) Pagos
const ins = db.prepare(`
  INSERT INTO pagos (servicio_id, monto, fecha_pago, periodo, estado, recibo_url, transfer_url, descripcion, notas)
  VALUES (?,?,?,?,?,?,?,?,?)
`);
const dup = db.prepare(`SELECT id FROM pagos WHERE servicio_id=? AND fecha_pago=? AND monto=?`);

const PAGOS = [
  // Contrato/Renta
  { srv: idRenta,    monto: 15080, fecha: '2026-01-17', recibo: 'https://photos.app.goo.gl/63955vPqWQ4h2hXj7', desc: 'Renta Enero 2026' },
  { srv: idPoliza,   monto: 7500,  fecha: '2026-01-17', recibo: 'https://photos.app.goo.gl/Cy1vMaoRSKR26raW8', desc: 'Póliza arrendamiento' },
  { srv: idDeposito, monto: 580,   fecha: '2026-01-17', recibo: 'https://photos.app.goo.gl/jmsUjcxfv6TTX9fh9', desc: 'Diferencia depósito (depósito total $15,080)' },
  // Variables
  { srv: idKLGA,     monto: 1000, fecha: '2026-01-24', recibo: 'https://photos.app.goo.gl/UE9hiZ4H5Ftet6ij8', transfer: 'https://photos.app.goo.gl/UE9hiZ4H5Ftet6ij8', desc: 'Pago KLGA Enero' },
  { srv: idJesus,    monto: 200,  fecha: '2026-01-24', recibo: 'https://photos.app.goo.gl/22rcyyQc8qPRuCus7', desc: 'Préstamo Jesús (en persona)', notas: 'No aplica transferencia, en persona' },
  { srv: idJesus,    monto: 300,  fecha: '2026-02-07', desc: 'Préstamo Jesús (en persona)', notas: 'No aplica recibo ni transferencia, en persona' },
  { srv: idTenencia, monto: 1250, fecha: '2026-01-07', recibo: 'https://photos.app.goo.gl/gqFkrcNGKu51j2x19', desc: 'Tenencia Carro Pago 1' },
  { srv: idKLGA,     monto: 1000, fecha: '2026-02-25', recibo: 'https://photos.app.goo.gl/xWBvme2pNETWtedp6', transfer: 'https://photos.app.goo.gl/xWBvme2pNETWtedp6', desc: 'Pago KLGA Febrero' },
];

let added = 0, skipped = 0;
const tx = db.transaction(() => {
  for (const p of PAGOS) {
    if (dup.get(p.srv, p.fecha, p.monto)) { skipped++; continue; }
    ins.run(p.srv, p.monto, p.fecha, p.fecha.slice(0,7), 'pagado', p.recibo ?? null, p.transfer ?? null, p.desc ?? null, p.notas ?? null);
    added++;
    console.log(`+ ${p.fecha} srv=${p.srv} $${p.monto} ${p.desc ?? ''}`);
  }
});
tx();

// 4) Contrato + documentos digitalizados
const insContrato = db.prepare(`INSERT INTO contratos (tipo, fecha_inicio, fecha_fin, monto, doc_url, notas) VALUES (?,?,?,?,?,?)`);
const dupC = db.prepare(`SELECT id FROM contratos WHERE tipo=? AND fecha_inicio=?`);

const CONTRATOS = [
  { tipo: 'Arrendamiento 2026', inicio: '2026-01-18', fin: '2027-01-17', monto: 15080, doc: 'https://photos.app.goo.gl/aFDBxn72d7MmqXgt6', notas: 'Renta mensual $15,080. Depósito garantía $15,080 (pagado 17-01-2026). Pagarés mensuales como garantía adicional. Copia de llaves entregada (2 juegos).' },
  { tipo: 'Pagaré Enero 2026', inicio: '2026-01-17', fin: null, monto: 15080, doc: 'https://photos.app.goo.gl/mauizgKmaAYWKLDG7', notas: 'Pagaré entregado como garantía mes Enero 2026.' },
];
for (const c of CONTRATOS) {
  if (dupC.get(c.tipo, c.inicio)) continue;
  insContrato.run(c.tipo, c.inicio, c.fin, c.monto, c.doc, c.notas);
  console.log(`+ contrato: ${c.tipo}`);
}

console.log(`\nPagos agregados: ${added} | Saltados: ${skipped}`);
console.log('\n--- Resumen DB ---');
console.log('Servicios:', db.prepare('SELECT COUNT(*) as c FROM servicios').get().c);
console.log('Pagos:', db.prepare('SELECT COUNT(*) as c FROM pagos').get().c);
console.log('Contratos:', db.prepare('SELECT COUNT(*) as c FROM contratos').get().c);
