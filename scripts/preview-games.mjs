import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { games, gameFromPath, gameMetadata } from '../functions/utils/games.ts';
import { stripTypeScriptTypes } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

// Test-only server, never deployed with public/. No bot token, DB or payments.
const root=resolve(fileURLToPath(new URL('../public/',import.meta.url)));
const source=await readFile(new URL('../functions/utils/tiers.ts',import.meta.url),'utf8');
const ts=stripTypeScriptTypes(source).replace("'./telegram'",JSON.stringify(new URL('../functions/utils/telegram.ts',import.meta.url).href));
const tiersUrl='data:text/javascript;base64,'+Buffer.from(ts).toString('base64');
const {plans}=await import(tiersUrl);
const workspaceSource=stripTypeScriptTypes(await readFile(new URL('../functions/api/workspace.ts',import.meta.url),'utf8')).replaceAll("'../utils/telegram'",JSON.stringify(new URL('../functions/utils/telegram.ts',import.meta.url).href)).replaceAll("'../utils/games'",JSON.stringify(new URL('../functions/utils/games.ts',import.meta.url).href)).replaceAll("'../utils/tiers'",JSON.stringify(tiersUrl));
const {handleWorkspace}=await import('data:text/javascript;base64,'+Buffer.from(workspaceSource).toString('base64'));
const sqlite=new DatabaseSync(':memory:');sqlite.exec(await readFile(new URL('../schema.sql',import.meta.url),'utf8'));sqlite.exec('INSERT INTO users VALUES (1,0,0)');
const previewDb={prepare(sql){return {bind(...args){return {run:async()=>({meta:{changes:sqlite.prepare(sql).run(...args).changes}}),first:async()=>sqlite.prepare(sql).get(...args)||null,all:async()=>({results:sqlite.prepare(sql).all(...args)})};}};},batch:async statements=>{sqlite.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const port=Number(process.env.PORT||8788);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
function previewAudio(req,res,contents){
 const length=contents.length;
 const headers={'Content-Type':'audio/mpeg','Content-Length':length,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
 const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
 if(!range){
  res.writeHead(200,headers);
  return res.end(req.method==='HEAD'?undefined:contents);
 }
 const start=range[1]?Number(range[1]):Math.max(0,length-Number(range[2]));
 const end=range[1]&&range[2]?Math.min(length-1,Number(range[2])):length-1;
 if(!Number.isSafeInteger(start)||start>end||start>=length){
  res.writeHead(416,{'Content-Range':'bytes */'+length});
  return res.end();
 }
 headers['Content-Range']='bytes '+start+'-'+end+'/'+length;
 headers['Content-Length']=end-start+1;
 res.writeHead(206,headers);
 return res.end(req.method==='HEAD'?undefined:contents.subarray(start,end+1));
}
const reply=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(JSON.stringify(data));};
const localLikes=new Set();
const server=http.createServer(async(req,res)=>{
 try{
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return reply(res,403,{error:'Local demo only'});
  const u=new URL(req.url,'http://127.0.0.1:'+port);const tier=Number(req.headers.cookie?.match(/(?:^|;\s*)preview-tier=([0-3])(?:;|$)/)?.[1]||0);
  if(u.pathname==='/api/auth'&&req.method==='POST')return reply(res,200,{ok:true,tier,profile:{firstName:'Тестовый',lastName:'специалист',username:null},hasSubscription:tier>0,expiresAt:tier?Math.floor(Date.now()/1000)+2592000:null,plans,games:games.map(g=>({...g,...gameMetadata(g),likes:localLikes.has(g.id)?1:0,liked:localLikes.has(g.id)})),paymentsEnabled:false,preview:true});
  if(u.pathname==='/api/workspace'&&req.method==='POST'){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>16000)return reply(res,413,{error:'Invalid body'});}const response=await handleWorkspace({DB:previewDb},1,JSON.parse(raw),tier);res.writeHead(response.status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});return res.end(await response.text());}
  if(u.pathname==='/api/likes'&&req.method==='POST'){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>1024)return reply(res,400,{error:'Invalid body'});}const {gameId,liked}=JSON.parse(raw);if(!games.some(g=>g.id===gameId)||typeof liked!=='boolean')return reply(res,400,{error:'INVALID_LIKE'});if(liked)localLikes.add(gameId);else localLikes.delete(gameId);return reply(res,200,{ok:true,gameId,liked,likes:liked?1:0});}
  if(u.pathname==='/api/subscribe')return reply(res,503,{error:'PAYMENTS_DISABLED'});
  if(u.pathname==='/__preview/tier'&&req.method==='POST'){
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>1024)return reply(res,400,{error:'Invalid body'});}
   const next=JSON.parse(raw).tier;if(![0,1,2,3].includes(next))return reply(res,400,{error:'Invalid tier'});
   return reply(res,200,{ok:true},{'Set-Cookie':'preview-tier='+next+'; Path=/; HttpOnly; SameSite=Strict'});
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return reply(res,405,{error:'Method not allowed'});
  const pathname=decodeURIComponent(u.pathname);
  if(pathname!==u.pathname||pathname.includes('\\')||pathname.includes('%'))return reply(res,403,{error:'Forbidden'});
  if(pathname.toLowerCase().startsWith('/games/')){const g=gameFromPath(u.pathname);if(!g||(g.access==='premium'&&tier<g.level))return reply(res,403,{error:'Недостаточный уровень доступа'});}
  const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return reply(res,403,{error:'Forbidden'});
  let contents=await readFile(file);
  if(file===resolve(root,'index.html'))contents=Buffer.from(contents.toString('utf8').replace('<script async src="https://telegram.org/js/telegram-web-app.js"></script>',''));
  if(extname(file)==='.mp3')return previewAudio(req,res,contents);
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:contents);
 }catch{reply(res,404,{error:'Not found'});}
});
server.listen(port,'127.0.0.1',()=>console.log('Локальный ЛогоКлуб: http://127.0.0.1:'+port+' — оплата отключена.'));
