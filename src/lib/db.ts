import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const DB_PATH = process.env.DB_PATH || path.resolve(process.cwd(), 'data/gastos.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS servicios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL UNIQUE,
  categoria TEXT NOT NULL CHECK(categoria IN ('fijo','variable','deuda')),
  periodicidad TEXT NOT NULL CHECK(periodicidad IN ('mensual','bimestral','anual','eventual')),
  proveedor TEXT,
  cuenta_ref TEXT,
  dia_corte INTEGER,
  activo INTEGER NOT NULL DEFAULT 1,
  monto_objetivo REAL,
  notas TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pagos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  servicio_id INTEGER NOT NULL REFERENCES servicios(id) ON DELETE RESTRICT,
  monto REAL NOT NULL,
  fecha_pago TEXT NOT NULL,
  periodo TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pagado' CHECK(estado IN ('pagado','pendiente','rechazado')),
  folio TEXT,
  recibo_url TEXT,
  transfer_url TEXT,
  descripcion TEXT,
  notas TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contratos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  fecha_inicio TEXT,
  fecha_fin TEXT,
  monto REAL,
  doc_url TEXT,
  notas TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pagos_periodo ON pagos(periodo);
CREATE INDEX IF NOT EXISTS idx_pagos_servicio ON pagos(servicio_id);
`);

// Migraciones
const cols = db.prepare(`PRAGMA table_info(servicios)`).all() as any[];
if (!cols.some((c) => c.name === 'monto_objetivo')) {
  db.exec(`ALTER TABLE servicios ADD COLUMN monto_objetivo REAL`);
}
if (!cols.some((c) => c.name === 'naturaleza')) {
  db.exec(`ALTER TABLE servicios ADD COLUMN naturaleza TEXT NOT NULL DEFAULT 'gasto'`);
  // 'gasto' | 'deuda_propia' | 'prestamo_otorgado'
}

const count = db.prepare('SELECT COUNT(*) as c FROM servicios').get() as { c: number };
if (count.c === 0) {
  const ins = db.prepare(`INSERT INTO servicios (nombre, categoria, periodicidad, proveedor) VALUES (?,?,?,?)`);
  const seed = [
    ['Gas', 'fijo', 'mensual', 'Gas Natural'],
    ['Agua', 'fijo', 'bimestral', 'SACMEX'],
    ['Luz/CFE', 'fijo', 'bimestral', 'CFE'],
    ['Internet', 'fijo', 'mensual', null],
    ['Renta', 'fijo', 'mensual', null],
    ['KLGA', 'fijo', 'mensual', null],
  ];
  const tx = db.transaction(() => seed.forEach((s) => ins.run(...s)));
  tx();
}

export type Servicio = {
  id: number;
  nombre: string;
  categoria: 'fijo' | 'variable';
  periodicidad: 'mensual' | 'bimestral' | 'anual' | 'eventual';
  proveedor: string | null;
  cuenta_ref: string | null;
  dia_corte: number | null;
  activo: number;
  notas: string | null;
};

export type Pago = {
  id: number;
  servicio_id: number;
  monto: number;
  fecha_pago: string;
  periodo: string;
  estado: 'pagado' | 'pendiente' | 'rechazado';
  folio: string | null;
  recibo_url: string | null;
  transfer_url: string | null;
  descripcion: string | null;
  notas: string | null;
};
