import type { APIRoute } from 'astro';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { syncMD } from '../../lib/sync-md';

const ROOT = path.resolve(process.cwd(), '..');

export const POST: APIRoute = async () => {
  syncMD();
  return new Promise<Response>((resolve) => {
    const proc = spawn('python', ['scripts/convert.py'], { cwd: ROOT, shell: true });
    let out = '';
    let err = '';
    proc.stdout.on('data', (d) => (out += d.toString()));
    proc.stderr.on('data', (d) => (err += d.toString()));
    proc.on('close', (code) => {
      resolve(
        new Response(
          JSON.stringify({
            code,
            out: out.slice(-2000),
            err: err.slice(-2000),
            pdf: code === 0 ? '/api/pdf' : null,
          }),
          { status: code === 0 ? 200 : 500, headers: { 'Content-Type': 'application/json' } }
        )
      );
    });
  });
};
