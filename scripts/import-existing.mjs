// Importa datos del gastos_fijos.md actual al DB SQLite.
// Run: node scripts/import-existing.mjs
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = path.resolve('data/gastos.db');
const MD_PATH = path.resolve('../markdowns/gastos_fijos.md');

if (!fs.existsSync(DB_PATH)) { console.error('DB no existe. Levanta /web primero.'); process.exit(1); }
if (!fs.existsSync(MD_PATH)) { console.error('MD no existe:', MD_PATH); process.exit(1); }

const db = new Database(DB_PATH);
db.pragma('foreign_keys = ON');

const md = fs.readFileSync(MD_PATH, 'utf8');

// Mapeo nombre fila → servicio canonico
const MAP = [
  { re: /gas/i, nombre: 'Gas' },
  { re: /agua/i, nombre: 'Agua' },
  { re: /el[eé]ctric|cfe|luz/i, nombre: 'Luz/CFE' },
  { re: /internet/i, nombre: 'Internet' },
  { re: /renta/i, nombre: 'Renta' },
  { re: /klga/i, nombre: 'KLGA' },
  { re: /medidor/i, nombre: 'Renovación Medidor Gas' },
];

function findServicio(label) {
  const cleaned = label.replace(/^\d+\.-\s*/, '').trim();
  for (const m of MAP) if (m.re.test(cleaned)) return m.nombre;
  return null;
}

function ensureServicio(nombre) {
  let row = db.prepare('SELECT id FROM servicios WHERE nombre=?').get(nombre);
  if (!row) {
    const r = db.prepare(`INSERT INTO servicios (nombre, categoria, periodicidad) VALUES (?, 'fijo', 'mensual')`).run(nombre);
    row = { id: r.lastInsertRowid };
    console.log('+ servicio nuevo:', nombre);
  }
  return row.id;
}

// fecha DD/MM/YYYY → YYYY-MM-DD
function parseFecha(s) {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

const lines = md.split('\n');
let imported = 0, skipped = 0;
const insPago = db.prepare(`
  INSERT INTO pagos (servicio_id, monto, fecha_pago, periodo, estado, recibo_url, transfer_url, descripcion)
  VALUES (?,?,?,?,?,?,?,?)
`);
const dupCheck = db.prepare(`SELECT id FROM pagos WHERE servicio_id=? AND fecha_pago=? AND monto=?`);

const tx = db.transaction(() => {
  for (const line of lines) {
    if (!line.startsWith('|')) continue;
    if (/^\|\s*-+/.test(line)) continue;
    if (/Servicio\s*\|\s*Monto/i.test(line)) continue;

    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 5) continue;

    const [label, montoStr, fechaStr, recibo, transfer, mes] = cells;
    const servicioNombre = findServicio(label);
    if (!servicioNombre) { skipped++; continue; }
    if (!montoStr || !fechaStr) { skipped++; continue; }

    const monto = parseFloat(montoStr.replace(/[^0-9.]/g, ''));
    const fecha = parseFecha(fechaStr);
    if (!monto || !fecha) { skipped++; continue; }

    const servicio_id = ensureServicio(servicioNombre);
    if (dupCheck.get(servicio_id, fecha, monto)) { skipped++; continue; }

    const periodo = fecha.slice(0, 7);
    insPago.run(servicio_id, monto, fecha, periodo, 'pagado', recibo || null, transfer || null, label.replace(/^\d+\.-\s*/, '').trim());
    imported++;
    console.log(`+ ${fecha} ${servicioNombre} $${monto}`);
  }
});
tx();

console.log(`\nImportados: ${imported}  | Saltados: ${skipped}`);
