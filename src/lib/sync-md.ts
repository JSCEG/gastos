import fs from 'node:fs';
import path from 'node:path';
import { db } from './db';

const MD_DIR = path.resolve(process.cwd(), '../markdowns');

const linkOrEmpty = (u: string | null) => (u ? u : '');

function tableHeader() {
  return [
    '| # | Servicio | Categoría | Monto | Fecha Pago | Periodo | Estado | Folio | Recibo | Transferencia | Descripción |',
    '|---|----------|-----------|-------|------------|---------|--------|-------|--------|---------------|-------------|',
  ].join('\n');
}

function row(i: number, p: any) {
  return `| ${i} | ${p.servicio_nombre} | ${p.categoria} | ${p.monto.toFixed(2)} | ${p.fecha_pago} | ${p.periodo} | ${p.estado} | ${p.folio ?? ''} | ${linkOrEmpty(p.recibo_url)} | ${linkOrEmpty(p.transfer_url)} | ${(p.descripcion ?? '').replace(/\|/g, '\\|')} |`;
}

export function syncMD() {
  fs.mkdirSync(MD_DIR, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  const periodoActual = today.slice(0, 7);

  const fijos: any[] = db
    .prepare(
      `SELECT p.*, s.nombre as servicio_nombre, s.categoria FROM pagos p
       JOIN servicios s ON s.id = p.servicio_id WHERE s.categoria = 'fijo'
       ORDER BY p.fecha_pago ASC`
    )
    .all();
  const variables: any[] = db
    .prepare(
      `SELECT p.*, s.nombre as servicio_nombre, s.categoria FROM pagos p
       JOIN servicios s ON s.id = p.servicio_id WHERE s.categoria = 'variable'
       ORDER BY p.fecha_pago ASC`
    )
    .all();
  const contratos: any[] = db.prepare(`SELECT * FROM contratos ORDER BY fecha_inicio DESC`).all();

  const fijosMd = `---
tipo: gastos_fijos
periodo: ${periodoActual}
ubicacion: Departamento 401
fecha_creacion: ${today}
---
# Gastos Fijos

## Servicios Básicos

${tableHeader()}
${fijos.map((p, i) => row(i + 1, p)).join('\n')}

## Notas

${fijos.filter((p) => p.notas).map((p) => `- [${p.fecha_pago} ${p.servicio_nombre}] ${p.notas}`).join('\n')}
`;

  const varsMd = `---
tipo: gastos_variables
periodo: ${periodoActual}
fecha_creacion: ${today}
---
# Gastos Variables

${tableHeader()}
${variables.map((p, i) => row(i + 1, p)).join('\n')}
`;

  const contratosMd = `---
tipo: contratos
fecha_creacion: ${today}
---
# Contratos

| # | Tipo | Inicio | Fin | Monto | Documento | Notas |
|---|------|--------|-----|-------|-----------|-------|
${contratos
  .map(
    (c, i) =>
      `| ${i + 1} | ${c.tipo} | ${c.fecha_inicio ?? ''} | ${c.fecha_fin ?? ''} | ${c.monto ?? ''} | ${c.doc_url ?? ''} | ${(c.notas ?? '').replace(/\|/g, '\\|')} |`
  )
  .join('\n')}
`;

  fs.writeFileSync(path.join(MD_DIR, 'gastos_fijos.md'), fijosMd);
  fs.writeFileSync(path.join(MD_DIR, 'gastos_variables.md'), varsMd);
  fs.writeFileSync(path.join(MD_DIR, 'contratos.md'), contratosMd);

  return { fijos: fijos.length, variables: variables.length, contratos: contratos.length };
}
