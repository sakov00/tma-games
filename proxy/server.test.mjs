import assert from 'node:assert/strict';
import {test} from 'node:test';
import http from 'node:http';
import {createProxy} from './server.mjs';

const listen=async server=>{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});return `http://127.0.0.1:${server.address().port}`;};
const session='session=fake-signed-session';
async function fixture(t,enableAuth=false){
 const calls=[];
 const upstream=http.createServer((req,res)=>{
  let body='';req.on('data',c=>{body+=c;});req.on('end',()=>{
   calls.push({path:req.url,method:req.method,headers:req.headers,body});
   if(req.url==='/demo/index.html'){res.writeHead(308,{location:'/demo/'});return res.end();}
   if(req.url==='/demo/redirect-external'){res.writeHead(302,{location:'https://example.invalid/'});return res.end();}
   if(req.url.startsWith('/games/sound-memory')&&req.headers.cookie!==session){res.writeHead(403);return res.end('Forbidden');}
   if(req.url==='/api/auth'){res.writeHead(200,{'set-cookie':[`${session}; HttpOnly; Secure; SameSite=None; Path=/`,'other=no; Secure','session=bad; Domain=example.invalid; Secure; HttpOnly'],'content-type':'application/json'});return res.end('{"ok":true}');}
   res.writeHead(200,{'content-type':'text/plain','cache-control':'public, max-age=60'});res.end('fixture');
  });
 });
 const origin=await listen(upstream);const proxy=createProxy({origin,enableAuth,timeoutMs:1000});const url=await listen(proxy);
 t.after(()=>{proxy.closeAllConnections();upstream.closeAllConnections();return Promise.all([new Promise(r=>proxy.close(r)),new Promise(r=>upstream.close(r))]);});
 return {url,calls};
}
test('default pilot permits demo but blocks authenticated pages, API and payments',async t=>{
 const {url,calls}=await fixture(t);assert.equal((await fetch(url+'/_health')).status,200);
 for(const path of ['/demo/','/styles.css','/game-assets/art/a03.jpg','/games/sound-hunt/?demo=1','/games/picture-match/?demo=1','/games/meaning-detective/?demo=1','/games/logic-chain/?demo=1'])assert.equal((await fetch(url+path)).status,200);
 for(const path of ['/games/sound-memory/?demo=1','/games/sound-hunt/','/api/auth','/api/workspace','/api/subscribe','/api/webhook'])assert.equal((await fetch(url+path,{method:path.startsWith('/api/')?'POST':'GET'})).status,403);
 assert.equal(calls.length,7);
});
test('authentication mode preserves signed session, method, query and access denial; no payments',async t=>{
 const {url,calls}=await fixture(t,true);
 const a=await fetch(url+'/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:'{"initData":"test"}'});
 assert.equal(a.status,200);assert.equal(a.headers.getSetCookie().length,1);assert.match(a.headers.getSetCookie()[0],/HttpOnly; Secure/);assert.equal(a.headers.get('cache-control'),'private, no-store');assert.equal(calls[0].body,'{"initData":"test"}');
 assert.equal((await fetch(url+'/games/sound-memory/?sound=%D0%A0')).status,403);
 const b=await fetch(url+'/games/sound-memory/?sound=%D0%A0',{headers:{cookie:`unrelated=123; ${session}`}});assert.equal(b.status,200);assert.equal(b.headers.get('cache-control'),'private, no-store');assert.equal(calls.at(-1).headers.cookie,session);assert.equal(calls.at(-1).path,'/games/sound-memory/?sound=%D0%A0');
 assert.equal((await fetch(url+'/api/subscribe',{method:'POST'})).status,403);
 const workspace=await fetch(url+'/api/workspace',{method:'POST',headers:{cookie:session,'content-type':'application/json'},body:'{"action":"list"}'});assert.equal(workspace.status,200);assert.equal(workspace.headers.get('cache-control'),'private, no-store');assert.equal(calls.at(-1).body,'{"action":"list"}');assert.equal(calls.at(-1).headers.cookie,session);
});
test('canonical redirects stay same-origin and arbitrary destinations cannot be proxied',async t=>{
 const {url,calls}=await fixture(t);const r=await fetch(url+'/demo/index.html',{redirect:'manual'});assert.equal(r.status,308);assert.equal(r.headers.get('location'),'/demo/');
 for(const path of ['/game-assets/%2f..%2fapi/auth','/anything','/api/webhook'])assert.ok([400,403].includes((await fetch(url+path)).status));assert.equal(calls.length,1);
});
