import type { Env } from '../utils/telegram';
import { session } from '../utils/telegram';
import { gameFromPath } from '../utils/games';
import { entitlement, demoFullAccess, isAdmin } from '../utils/tiers';

const denied = () => new Response('Forbidden', { status: 403, headers: { 'Cache-Control': 'private, no-store' } });

export const onRequest: PagesFunction<Env> = async (context) => {
 const { request, env } = context;
 const url = new URL(request.url);
 const path = url.pathname;
 const game = gameFromPath(path);
 if (!game) return denied();

 // Pages redirects index.html to the canonical directory URL. Allow both, never arbitrary assets.
 const guestDemo = game.access === 'free' && (path === `/games/${game.id}/index.html` || path === `/games/${game.id}/`)
   && url.searchParams.get('demo') === '1' && (request.method === 'GET' || request.method === 'HEAD');
 try {
  if (!guestDemo) {
  const id = await session(request, env);
  if (!id) return denied();
  if (game.access === 'premium' && !demoFullAccess(env) && !isAdmin(env,id)) {
   // A valid account session alone does not grant Premium access.
   const access = await entitlement(env, id);
   if (access.tier < game.level) return denied();
  }
  }
 } catch {
  console.error('Game authorization failed');
  return new Response('Service unavailable', { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
 }

 const r = await context.next();
 const h = new Headers(r.headers);
 h.set('Cache-Control', 'private, no-store');
 h.set('Vary', 'Cookie');
 h.set('X-Content-Type-Options', 'nosniff');
 const match = path.match(/\.(br|gz)$/);
 if (match && r.ok) {
  h.set('Content-Encoding', match[1] === 'br' ? 'br' : 'gzip');
  const base = path.slice(0, -match[0].length);
  h.set('Content-Type', base.endsWith('.wasm') ? 'application/wasm' : base.endsWith('.js') ? 'application/javascript' : 'application/octet-stream');
 }
 return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
};
