import type { Env } from '../utils/telegram';
import { authenticate, json } from '../utils/telegram';
import { isAdmin } from '../utils/tiers';
import { games } from '../utils/games';

export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
 try {
  const id = await authenticate(request,env);
  if (!id) return json({error:'INVALID_INIT_DATA'},401);
  if (!isAdmin(env,id)) return json({error:'FORBIDDEN'},403);
  const users = await env.DB.prepare('SELECT COUNT(*) AS total FROM users').bind().first<{total:number}>();
  const likes = await env.DB.prepare('SELECT COUNT(*) AS total FROM game_likes').bind().first<{total:number}>();
  return json({ok:true,users:users?.total ?? 0,likes:likes?.total ?? 0,games:games.filter(g=>g.enabled).length});
 } catch { return json({error:'ADMIN_UNAVAILABLE'},503); }
};
