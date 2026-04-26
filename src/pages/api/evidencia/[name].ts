import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(process.cwd(), '../markdowns/evidencias');

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.gif': 'image/gif', '.pdf': 'application/pdf',
};

export const GET: APIRoute = ({ params }) => {
  const name = params.name as string;
  if (!name || name.includes('..') || name.includes('/')) return new Response('Bad', { status: 400 });
  const fp = path.join(DIR, name);
  if (!fs.existsSync(fp)) return new Response('Not found', { status: 404 });
  const ext = path.extname(name).toLowerCase();
  return new Response(fs.readFileSync(fp), {
    headers: { 'Content-Type': MIME[ext] ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=300' },
  });
};
