import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const UPLOAD_DIR = path.resolve(process.cwd(), '../markdowns/evidencias');

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const file = form.get('file') as File | null;
  if (!file) return new Response(JSON.stringify({ error: 'No file' }), { status: 400 });

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.name) || '.jpg';
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(ext, '');
  const hash = crypto.randomBytes(4).toString('hex');
  const filename = `${Date.now()}_${safe}_${hash}${ext}`;
  const dest = path.join(UPLOAD_DIR, filename);
  const buf = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(dest, buf);

  return new Response(
    JSON.stringify({ filename, path: `evidencias/${filename}`, tag: `[IMG:${filename}]` }),
    { headers: { 'Content-Type': 'application/json' } }
  );
};
