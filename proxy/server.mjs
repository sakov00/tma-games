import http from 'node:http';
import https from 'node:https';
import { pathToFileURL } from 'node:url';

const ORIGIN = 'https://tma-games.pages.dev';
const FREE_GAME = /^\/games\/(sound-hunt|sound-train|phrase-builder|picture-match|meaning-detective|logic-chain)\/(?:index\.html)?$/;
const AUTH_API = new Set(['/api/auth','/api/likes','/api/admin','/api/workspace']);
const STATIC = /^\/(?:styles\.css|app\.js|game-assets\/[a-zA-Z0-9._/-]+)$/;
const GAME = /^\/games\/[a-z0-9-]+(?:\/[a-zA-Z0-9._/-]*)?$/;
const RESPONSE_HEADERS = new Set(['content-type','content-length','content-encoding','content-range','accept-ranges','cache-control','etag','last-modified','vary','x-content-type-options','content-security-policy','referrer-policy']);
const REQUEST_HEADERS = ['accept','accept-encoding','accept-language','content-type','content-length','if-none-match','if-modified-since','range','user-agent'];

function reply(res,status,message){
 res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 res.end(message);
}
function proxyPath(raw,origin){
 if(typeof raw!=='string'||!raw.startsWith('/')||raw.startsWith('//')||raw.length>4096)return null;
 const path=raw.split('?')[0];
 if(path.includes('%')||path.includes('\\')||path.includes('//')||path.split('/').some(s=>s==='.'||s==='..'))return null;
 try{const u=new URL(raw,origin);return u.origin===origin&&u.pathname===path?u:null;}catch{return null;}
}

// Origin is fixed in production. The parameter exists only for isolated tests.
export function createProxy({origin=ORIGIN,enableAuth=false,timeoutMs=5000}={}){
 const originUrl=new URL(origin);
 const connection=originUrl.protocol==='https:'?https:http;
 return http.createServer((req,res)=>{
  const u=proxyPath(req.url,originUrl.origin);
  if(!u)return reply(res,400,'Invalid request');
  const read=req.method==='GET'||req.method==='HEAD';
  if(u.pathname==='/_health'&&read)return reply(res,200,'OK');
  const publicPage=u.pathname==='/'||u.pathname==='/demo/'||u.pathname==='/demo'||u.pathname==='/demo/index.html'||STATIC.test(u.pathname);
  const guest=FREE_GAME.test(u.pathname)&&u.searchParams.get('demo')==='1';
  const game=GAME.test(u.pathname);
  const api=enableAuth&&AUTH_API.has(u.pathname)&&req.method==='POST';
  if(!(read&&(publicPage||guest||(enableAuth&&game)))&&!api)return reply(res,403,'Forbidden');
  // Only test routes are exposed until the owner explicitly enables authenticated traffic.
  const headers={};
  for(const name of REQUEST_HEADERS)if(req.headers[name]!==undefined)headers[name]=req.headers[name];
  if(!headers['user-agent'])headers['user-agent']='LogoClub-access-gateway/1.0';
  if(enableAuth&&(api||game)&&typeof req.headers.cookie==='string'){
   const session=req.headers.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith('session='));
   if(session)headers.cookie=session;
  }
  if(api&&typeof req.headers['x-telegram-init-data']==='string')headers['x-telegram-init-data']=req.headers['x-telegram-init-data'];
  // Prevent unbounded body uploads and never relay arbitrary methods or destinations.
  const declared=Number(req.headers['content-length']||0);
  if(api&&(!Number.isSafeInteger(declared)||declared<0||declared>32768))return reply(res,413,'Request too large');
  if(read)delete headers['content-length'];
  let upstream;
  let timer;
  const fail=()=>{clearTimeout(timer);if(res.writableEnded||res.destroyed)return;if(!res.headersSent)reply(res,502,'Сервер временно недоступен. Повторите попытку.');else res.destroy();};
  upstream=connection.request(u,{method:req.method,headers},up=>{
   const out={};
   for(const [name,value] of Object.entries(up.headers))if(RESPONSE_HEADERS.has(name)&&value!==undefined)out[name]=value;
   if(up.headers.location){
    let dest;try{dest=new URL(up.headers.location,u);}catch{}
    if(!dest||dest.origin!==originUrl.origin){up.resume();return fail();}
    out.location=dest.pathname+dest.search+dest.hash;
   }
   if(enableAuth&&api&&Array.isArray(up.headers['set-cookie'])){
    const cookies=up.headers['set-cookie'].filter(v=>v.startsWith('session=')&&!/;\s*domain\s*=/i.test(v)&&/;\s*httponly\b/i.test(v)&&/;\s*secure\b/i.test(v));
    if(cookies.length)out['set-cookie']=cookies;
   }
   if(api||game)out['cache-control']='private, no-store';
   out['x-content-type-options']='nosniff';
   // Keep the bytes unchanged, including precompressed Unity assets.
   res.writeHead(up.statusCode||502,out);up.on('error',fail);up.pipe(res);
  });
  timer=setTimeout(()=>{upstream.destroy();fail();},timeoutMs);
  res.on('close',()=>{clearTimeout(timer);upstream.destroy();});
  res.on('finish',()=>clearTimeout(timer));
  upstream.on('error',fail);
  if(api){let received=0;req.on('data',chunk=>{received+=chunk.length;if(received>32768){upstream.destroy();req.destroy();}else upstream.write(chunk);});req.on('end',()=>upstream.end());req.on('error',()=>upstream.destroy());}
  else{req.resume();upstream.end();}
 });
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const port=Number(process.env.PORT||3000);
 const server=createProxy({enableAuth:process.env.ENABLE_TELEGRAM_AUTH==='true',timeoutMs:15000});
 server.listen(port,'0.0.0.0',()=>console.log('LogoClub access gateway started'));
}
