import type { Env } from '../utils/telegram';
import { json, now, session, validate } from '../utils/telegram';
import { games } from '../utils/games';
import { entitlement, isAdmin, demoFullAccess } from '../utils/tiers';

const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const text = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0,max) : '';
const number = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const bands = ['3-5','6-7','8-10','10plus'];
const statuses = ['','самостоятельно','с подсказкой','повторить'];
function sanitizeSettings(v: any) {
 return { sound: typeof v?.sound === 'string' && /^[А-ЯЁ]$/.test(v.sound) ? v.sound : '',
  position: ['any','start','middle','end'].includes(v?.position) ? v.position : 'any',
  difficulty: ['easy','normal','hard'].includes(v?.difficulty) ? v.difficulty : 'normal',
  count: number(v?.count,2,30) ? v.count : 10,
  mode: ['picture','text','mixed'].includes(v?.mode) ? v.mode : 'mixed', hints: v?.hints !== false };
}
const invalid = () => json({error:'INVALID_WORKSPACE_REQUEST'},400);
const forbidden = () => json({error:'WORKSPACE_TIER_REQUIRED'},403);
export async function handleWorkspace(env: Env, owner: number, body: any, previewTier?: number) {
 const tier = previewTier ?? (isAdmin(env,owner)||demoFullAccess(env) ? 3 : (await entitlement(env,owner)).tier);
 const db=env.DB, q=(sql:string,...args:any[])=>db.prepare(sql).bind(...args);
 const game=(id:unknown)=>games.find(g=>g.id===id&&g.enabled);
 const allowed=(id:unknown)=>{const g=game(id);return !!g&&(g.access==='free'||tier>=g.level);};
 const action=body?.action;
 if(action==='list') {
  const [pupils,history,favorites,collections]=await Promise.all([
   q('SELECT pupil_id, alias, age_band, goal FROM pupils WHERE owner_id=? ORDER BY created_at DESC LIMIT 100',owner).all(),
   q('SELECT run_id, game_id, pupil_id, settings, started_at, finished_at, total, mistakes, manual_status FROM lesson_results WHERE owner_id=? ORDER BY started_at DESC LIMIT 100',owner).all(),
   q('SELECT game_id FROM game_favorites WHERE owner_id=? ORDER BY created_at DESC',owner).all(),
   q('SELECT collection_id,title,game_ids,settings FROM lesson_collections WHERE owner_id=? ORDER BY created_at DESC LIMIT 50',owner).all()
  ]);
  return json({ok:true,tier,pupils:pupils.results,history:history.results,favorites:favorites.results.map((r:any)=>r.game_id),collections:collections.results});
 }
 if(action==='savePupil'){
  if(tier<2)return forbidden();
  const alias=text(body.alias,40),goal=text(body.goal,100);if(!uuid(body.id)||!alias||!bands.includes(body.ageBand)||! /^[\p{L}\p{N}\s._-]+$/u.test(alias))return invalid();
  const existing=await q('SELECT pupil_id FROM pupils WHERE owner_id=? AND pupil_id=?',owner,body.id).first();
  if(!existing&&(await q('SELECT COUNT(*) AS n FROM pupils WHERE owner_id=?',owner).first<{n:number}>())!.n>=100)return json({error:'LIMIT'},409);
  await q('INSERT INTO pupils (owner_id,pupil_id,alias,age_band,goal,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(owner_id,pupil_id) DO UPDATE SET alias=excluded.alias,age_band=excluded.age_band,goal=excluded.goal',owner,body.id,alias,body.ageBand,goal,now()).run();
 }else if(action==='deletePupil'){
  if(!uuid(body.id))return invalid();
  await db.batch([q('UPDATE lesson_results SET pupil_id=NULL WHERE owner_id=? AND pupil_id=?',owner,body.id),q('DELETE FROM pupils WHERE owner_id=? AND pupil_id=?',owner,body.id)]);
 }else if(action==='favorite'){
  if(!game(body.gameId)||typeof body.enabled!=='boolean')return invalid();
  if(body.enabled){if(tier<1)return forbidden();await q('INSERT OR IGNORE INTO game_favorites VALUES (?,?,?)',owner,body.gameId,now()).run();}
  else await q('DELETE FROM game_favorites WHERE owner_id=? AND game_id=?',owner,body.gameId).run();
 }else if(action==='saveCollection'){
  if(tier<2||(body.custom===true&&tier<3))return forbidden();
  const title=text(body.title,60);if(!uuid(body.id)||!title||!Array.isArray(body.gameIds)||body.gameIds.length<1||body.gameIds.length>20||!body.gameIds.every(allowed))return invalid();
  const existing=await q('SELECT collection_id FROM lesson_collections WHERE owner_id=? AND collection_id=?',owner,body.id).first();
  if(!existing&&(await q('SELECT COUNT(*) AS n FROM lesson_collections WHERE owner_id=?',owner).first<{n:number}>())!.n>=50)return json({error:'LIMIT'},409);
  await q('INSERT INTO lesson_collections VALUES (?,?,?,?,?,?) ON CONFLICT(owner_id,collection_id) DO UPDATE SET title=excluded.title,game_ids=excluded.game_ids,settings=excluded.settings',owner,body.id,title,JSON.stringify([...new Set(body.gameIds)]),JSON.stringify(sanitizeSettings(body.custom===true?body.settings:null)),now()).run();
 }else if(action==='deleteCollection'){
  if(!uuid(body.id))return invalid();await q('DELETE FROM lesson_collections WHERE owner_id=? AND collection_id=?',owner,body.id).run();
 }else if(action==='start'||action==='finish'){
  if(!uuid(body.id)||!allowed(body.gameId))return forbidden();
  const pupil=body.pupilId||null;
  if(pupil!==null&&(tier<2||!uuid(pupil)||!await q('SELECT pupil_id FROM pupils WHERE owner_id=? AND pupil_id=?',owner,pupil).first()))return forbidden();
  const settings=JSON.stringify(sanitizeSettings(body.settings));
  if(action==='finish'){
   if(!number(body.total,1,30)||!number(body.mistakes,0,999))return invalid();
   await q('INSERT INTO lesson_results (owner_id,run_id,game_id,pupil_id,settings,started_at,finished_at,total,mistakes) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,run_id) DO UPDATE SET finished_at=excluded.finished_at,total=excluded.total,mistakes=excluded.mistakes WHERE lesson_results.finished_at IS NULL AND lesson_results.game_id=excluded.game_id',owner,body.id,body.gameId,pupil,settings,now(),now(),body.total,body.mistakes).run();
  }else await q('INSERT OR IGNORE INTO lesson_results (owner_id,run_id,game_id,pupil_id,settings,started_at) VALUES (?,?,?,?,?,?)',owner,body.id,body.gameId,pupil,settings,now()).run();
 }else if(action==='manual'){
  if(tier<2)return forbidden();if(!uuid(body.id)||!statuses.includes(body.status))return invalid();
  await q('UPDATE lesson_results SET manual_status=? WHERE owner_id=? AND run_id=? AND finished_at IS NOT NULL',body.status,owner,body.id).run();
 }else if(action==='deleteResult'){
  if(!uuid(body.id))return invalid();await q('DELETE FROM lesson_results WHERE owner_id=? AND run_id=?',owner,body.id).run();
 }else return invalid();
 return json({ok:true});
}

export const onRequestPost: PagesFunction<Env> = async ({request,env})=>{
 try{
  if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return invalid();
  const raw=await request.text();if(raw.length>16000)return invalid();const body=JSON.parse(raw);
  const id=typeof body?.initData==='string'&&body.initData ? await validate(body.initData,env) : await session(request,env);
  if(!id)return json({error:'INVALID_INIT_DATA'},401);
  if(!await env.DB.prepare('SELECT telegram_id FROM users WHERE telegram_id=?').bind(id).first())return json({error:'INVALID_INIT_DATA'},401);
  return await handleWorkspace(env,id,body);
 }catch{return json({error:'WORKSPACE_UNAVAILABLE'},503);}
};
