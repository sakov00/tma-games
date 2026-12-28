import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { games, gameFromPath } from '../functions/utils/games.ts';
import { stripTypeScriptTypes } from 'node:module';

// Test-only server, never deployed with public/. No bot token, DB or payments.
const root=resolve(fileURLToPath(new URL('../public/',import.meta.url)));
const source=await readFile(new URL('../functions/utils/tiers.ts',import.meta.url),'utf8');
const ts=stripTypeScriptTypes(source).replace("'./telegram'",JSON.stringify(new URL('../functions/utils/telegram.ts',import.meta.url).href));
const {plans}=await import('data:text/javascript;base64,'+Buffer.from(ts).toString('base64'));
const port=Number(process.env.PORT||8788);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
const reply=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(JSON.stringify(data));};
const localLikes=new Set();
const server=http.createServer(async(req,res)=>{
 try{
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return reply(res,403,{error:'Local demo only'});
  const u=new URL(req.url,'http://127.0.0.1:'+port);const tier=Number(req.headers.cookie?.match(/(?:^|;\s*)preview-tier=([0-3])(?:;|$)/)?.[1]||0);
  if(u.pathname==='/api/auth'&&req.method==='POST')return reply(res,200,{ok:true,tier,profile:{firstName:'Тестовый',lastName:'специалист',username:null},hasSubscription:tier>0,expiresAt:tier?Math.floor(Date.now()/1000)+2592000:null,plans,games:games.map(g=>({...g,likes:localLikes.has(g.id)?1:0,liked:localLikes.has(g.id)})),paymentsEnabled:false,preview:true});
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
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:contents);
 }catch{reply(res,404,{error:'Not found'});}
});
server.listen(port,'127.0.0.1',()=>console.log('Локальный ЛогоКлуб: http://127.0.0.1:'+port+' — оплата отключена.'));
