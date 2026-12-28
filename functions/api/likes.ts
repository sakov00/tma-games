import type { Env } from '../utils/telegram';
import { authenticate, json, now } from '../utils/telegram';
import { games } from '../utils/games';

export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
 try {
  const id = await authenticate(request.clone(), env);
  if (!id) return json({error:'INVALID_INIT_DATA'},401);
  const body = await request.json<{gameId?:unknown;liked?:unknown}>();
  const game = games.find(g => g.enabled && g.id === body?.gameId);
  if (!game || typeof body.liked !== 'boolean') return json({error:'INVALID_LIKE'},400);
  // Explicit desired state, not a toggle: retries cannot double-count or undo a like.
  if (body.liked) await env.DB.prepare('INSERT OR IGNORE INTO game_likes(game_id,telegram_id,created_at) VALUES (?,?,?)').bind(game.id,id,now()).run();
  else await env.DB.prepare('DELETE FROM game_likes WHERE game_id=? AND telegram_id=?').bind(game.id,id).run();
  const result = await env.DB.prepare('SELECT COUNT(*) AS likes, MAX(CASE WHEN telegram_id=? THEN 1 ELSE 0 END) AS liked FROM game_likes WHERE game_id=?').bind(id,game.id).first<{likes:number;liked:number|null}>();
  return json({ok:true,gameId:game.id,likes:result?.likes ?? 0,liked:result?.liked === 1});
 } catch { return json({error:'LIKE_UNAVAILABLE'},503); }
};
