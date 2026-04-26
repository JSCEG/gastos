import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';

const PDF = path.resolve(process.cwd(), '../output/reporte_completo.pdf');

export const GET: APIRoute = () => {
  if (!fs.existsSync(PDF)) return new Response('PDF no generado aún', { status: 404 });
  const buf = fs.readFileSync(PDF);
  return new Response(buf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="reporte_completo.pdf"',
      'Cache-Control': 'no-store',
    },
  });
};
