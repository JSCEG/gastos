import type { APIRoute } from 'astro';
import { syncMD } from '../../lib/sync-md';

export const POST: APIRoute = () => {
  const r = syncMD();
  return new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json' } });
};
