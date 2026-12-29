import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

// Node 22.20+ runs source TypeScript using its native type stripper. The URL
// adapter resolves the extensionless imports used by the Pages bundler.
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const moduleUrl = source => 'data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64');
const utils = moduleUrl(read('functions/utils/telegram.ts'));
const catalogSource = read('functions/utils/games.ts');
const catalog = moduleUrl(catalogSource);
const tiers = moduleUrl(read('functions/utils/tiers.ts').replaceAll('./telegram', utils));
const load = (path, games = catalog) => import(moduleUrl(read(path)
 .replaceAll('../utils/telegram', utils).replaceAll('../utils/games', games).replaceAll('../utils/tiers', tiers)));
const { onRequestPost: auth } = await load('functions/api/auth.ts');
const { onRequest: game } = await load('functions/games/_middleware.ts');
const { onRequestPost: subscribe } = await load('functions/api/subscribe.ts');
const { onRequestPost: likes } = await load('functions/api/likes.ts');
const { onRequestPost: admin } = await load('functions/api/admin.ts');
const { onRequestPost: webhook } = await load('functions/api/webhook.ts');
const { onRequestPost: workspace } = await load('functions/api/workspace.ts');
// Exercise the real middleware with the enabled Premium catalog entries.
const premiumCatalog = catalog;
const { onRequest: premiumGame } = await load('functions/games/_middleware.ts', premiumCatalog);

const secret = 'fake-local-test-token';
const current = () => Math.floor(Date.now() / 1000);
function initData(id = 123456789, age = 0) {
 const p = new URLSearchParams({ user: JSON.stringify({ id, first_name: 'Test' }), auth_date: String(current() - age) });
 p.sort();
 const check = [...p].map(([k, v]) => `${k}=${v}`).join('\n');
 const key = createHmac('sha256', 'WebAppData').update(secret).digest();
 p.set('hash', createHmac('sha256', key).update(check).digest('hex'));
 return p.toString();
}
function fixture() {
 const db = new DatabaseSync(':memory:');
 db.exec(read('schema.sql'));
 const env = { BOT_TOKEN: secret, DEMO_FULL_ACCESS: 'false', DB: { prepare(sql) {
  return { bind(...args) { return {
   run: async () => { const r=db.prepare(sql).run(...args); return {meta:{changes:r.changes}}; },
   first: async () => db.prepare(sql).get(...args) ?? null,
   all: async () => ({results:db.prepare(sql).all(...args)}),
  }; } };
 }, batch: async statements => { db.exec('BEGIN'); try { const results=[];for(const statement of statements)results.push(await statement.run());db.exec('COMMIT');return results; } catch(e){db.exec('ROLLBACK');throw e;} } } };
 return { db, env };
}
const post = (env, raw) => auth({ env, request: new Request('https://example.invalid/api/auth', {
 method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: raw }),
}) });
const cookieFrom = response => response.headers.get('Set-Cookie').split(';')[0];
const getGame = (env, path, cookie, handler = game) => handler({ env,
 request: new Request('https://example.invalid' + path, { headers: cookie ? { Cookie: cookie } : {} }),
 next: async () => new Response('asset'),
});

test('workspace requires signed accounts, isolates pupils, results and collections, and enforces tiers', async () => {
 const {db,env}=fixture();env.ADMIN_TELEGRAM_ID='123456789';
 const owner=123456789,other=987654321;await post(env,initData(owner));await post(env,initData(other));
 const pupil='11111111-1111-4111-8111-111111111111',run='22222222-2222-4222-8222-222222222222',collection='33333333-3333-4333-8333-333333333333';
 const invoke=(id,body)=>workspace({env,request:new Request('https://example.invalid/api/workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,initData:id?initData(id):''})})});
 assert.equal((await invoke(null,{action:'list'})).status,401);
 const initial=await (await invoke(owner,{action:'list'})).json();assert.equal(initial.tier,3);
 assert.equal((await invoke(other,{action:'savePupil',id:pupil,alias:'Pupil',ageBand:'6-7'})).status,403);
 assert.equal((await invoke(owner,{action:'savePupil',id:pupil,alias:'Pupil',ageBand:'6-7'})).status,200);
 assert.equal((await invoke(other,{action:'list',ownerId:owner})).status,200);
 assert.equal((await (await invoke(other,{action:'list',ownerId:owner})).json()).pupils.length,0);
 assert.equal((await invoke(other,{action:'start',id:run,gameId:'harvest'})).status,403);
 assert.equal((await invoke(other,{action:'start',id:run,gameId:'sound-hunt',pupilId:pupil})).status,403);
 assert.equal((await invoke(owner,{action:'start',id:run,gameId:'harvest',pupilId:pupil})).status,200);
 assert.equal((await invoke(owner,{action:'finish',id:run,gameId:'harvest',pupilId:pupil,total:10,mistakes:3})).status,200);
 assert.equal((await invoke(owner,{action:'finish',id:run,gameId:'harvest',pupilId:pupil,total:20,mistakes:0})).status,200);
 assert.equal(db.prepare('SELECT total FROM lesson_results WHERE run_id=?').get(run).total,10);
 assert.equal((await invoke(other,{action:'manual',id:run,status:'самостоятельно'})).status,403);
 assert.equal((await invoke(owner,{action:'manual',id:run,status:'самостоятельно'})).status,200);
 assert.equal((await invoke(owner,{action:'saveCollection',id:collection,title:'Plan',gameIds:['harvest'],custom:true,settings:{sound:'Р',count:15}})).status,200);
 assert.equal((await invoke(other,{action:'favorite',gameId:'sound-hunt',enabled:true})).status,403);
 assert.equal((await invoke(owner,{action:'favorite',gameId:'sound-hunt',enabled:true})).status,200);
 await invoke(other,{action:'deletePupil',id:pupil});await invoke(other,{action:'deleteResult',id:run});await invoke(other,{action:'deleteCollection',id:collection});
 const final=await (await invoke(owner,{action:'list'})).json();assert.equal(final.pupils.length,1);assert.equal(final.history.length,1);assert.equal(final.history[0].manual_status,'самостоятельно');assert.equal(final.collections.length,1);assert.deepEqual(final.favorites,['sound-hunt']);
 assert.equal((await invoke(owner,{action:'deletePupil',id:pupil})).status,200);
 assert.equal(db.prepare('SELECT pupil_id FROM lesson_results WHERE run_id=?').get(run).pupil_id,null);
 const shortRun='44444444-4444-4444-8444-444444444444';
 const shortGame={id:shortRun,gameId:'school-folders',settings:{count:2}};
 assert.equal((await invoke(other,{action:'start',...shortGame})).status,403);
 assert.equal((await invoke(owner,{action:'start',...shortGame})).status,200);
 assert.equal((await invoke(owner,{action:'finish',...shortGame,total:2,mistakes:1})).status,200);
 const saved=db.prepare('SELECT settings,total FROM lesson_results WHERE run_id=?').get(shortRun);
 assert.equal(JSON.parse(saved.settings).count,2);
 assert.equal(saved.total,2);
});

test('new accounts register once, update last_seen and receive independent sessions', async () => {
 const { db, env } = fixture();
 const first = await post(env, initData());
 assert.equal(first.status, 200);
 const body = await first.json();
 assert.equal(body.hasSubscription, false);
 assert.equal(body.games.find(g => g.id === 'sound-hunt').access, 'free');
 assert.match(first.headers.get('Set-Cookie'), /HttpOnly; Secure; SameSite=None/);
 assert.match(first.headers.get('Set-Cookie'), /Max-Age=3600|Max-Age=3599/);
 const before = db.prepare('SELECT * FROM users WHERE telegram_id=?').get(123456789);
 assert.equal(before.created_at, before.last_seen_at);
 db.prepare('UPDATE users SET last_seen_at=? WHERE telegram_id=?').run(before.last_seen_at - 10, 123456789);
 assert.equal((await post(env, initData())).status, 200);
 const after = db.prepare('SELECT * FROM users WHERE telegram_id=?').get(123456789);
 assert.equal(after.created_at, before.created_at);
 assert.ok(after.last_seen_at >= before.last_seen_at);
 assert.equal((await post(env, initData(987654321))).status, 200);
 assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 2);
 assert.equal(db.prepare('SELECT count(*) AS n FROM payments').get().n, 0);
 assert.equal(db.prepare('SELECT count(*) AS n FROM subscriptions').get().n, 0);
 db.close();
});

test('invalid, modified or expired initData cannot register an account', async () => {
 const { db, env } = fixture();
 for (const raw of ['', initData().replace('123456789', '987654321'), initData(123456789, 86401), initData(123456789, -120), initData() + '&auth_date=1']) {
  const res = await post(env, raw);
  assert.equal(res.status, 401);
  assert.equal((await res.json()).error, 'INVALID_INIT_DATA');
  assert.match(res.headers.get('Set-Cookie'), /Max-Age=0/);
 }
 assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 0);
 db.close();
});

test('missing configuration or schema reports a safe retryable error', async () => {
 const { db, env } = fixture();
 assert.equal((await post({ ...env, BOT_TOKEN: '' }, initData())).status, 503);
 assert.equal((await post({ ...env, DB: undefined }, initData())).status, 503);
 db.exec('DROP TABLE users');
 const res = await post(env, initData());
 assert.equal(res.status, 503);
 assert.deepEqual(await res.json(), { ok: false, error: 'AUTH_UNAVAILABLE' });
 db.close();
});

test('free demo needs a valid session; unknown and ambiguous paths are denied', async () => {
 const { db, env } = fixture();
 const session = cookieFrom(await post(env, initData()));
 assert.equal((await getGame(env, '/games/sound-hunt/index.html')).status, 403);
 const res = await getGame(env, '/games/sound-hunt/index.html', session);
 assert.equal(res.status, 200);
 assert.equal(res.headers.get('Cache-Control'), 'private, no-store');
 assert.equal((await getGame(env, '/games/sound-hunt/game.wasm.br', session)).headers.get('Content-Encoding'), 'br');
 assert.equal((await getGame(env, '/games/sound-hunt/index.html', session.replace('123456789', '987654321'))).status, 403);
 for (const path of ['/games/syllable-garden/index.html', '/games/unknown/index.html', '/games/sound-hunt/%2f..%2fsyllable-garden/index.html', '/games/sound-hunt/%252e%252e/syllable-garden/index.html', '/games/sound-hunt/%5csyllable-garden/index.html']) {
  assert.equal((await getGame(env, path, session)).status, 403);
 }
 db.close();
});

test('Premium still requires an active server-side subscription for every request', async () => {
 const { db, env } = fixture();
 const session = cookieFrom(await post(env, initData()));
 const path = '/games/syllable-garden/index.html';
 assert.equal((await getGame(env, path, session, premiumGame)).status, 403);
 // Synthetic in-memory subscription only: no invoice, webhook or network call.
 db.prepare('INSERT INTO subscriptions (telegram_id,expires_at) VALUES (?,?)').run(123456789, current() + 600);
 assert.equal((await getGame(env, path, session, premiumGame)).status, 200);
 db.prepare('UPDATE subscriptions SET expires_at=? WHERE telegram_id=?').run(current() - 1, 123456789);
 assert.equal((await getGame(env, path, session, premiumGame)).status, 403);
 db.close();
});

test('public browser demo opens only the six free HTML entrypoints, never premium or arbitrary files', async () => {
 const { db, env } = fixture();
 for(const id of ['sound-hunt','sound-train','phrase-builder','picture-match','meaning-detective','logic-chain']) for(const entry of ['index.html','']) assert.equal((await getGame(env, `/games/${id}/${entry}?demo=1`)).status,200);
 assert.equal((await getGame(env,'/games/sound-memory/?demo=1')).status,403);
 assert.equal((await getGame(env,'/games/sound-hunt/')).status,403);
 for(const path of ['/games/sound-hunt/index.html','/games/sound-hunt/game.js?demo=1','/games/sound-hunt/index.html?demo=0','/games/sound-memory/index.html?demo=1','/games/unknown/index.html?demo=1','/games/sound-hunt/%2f..%2fsound-memory/index.html?demo=1']) assert.equal((await getGame(env,path)).status,403);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n,0);
 db.close();
});

test('the additive migration is repeatable and leaves payment schema intact', () => {
 const db = new DatabaseSync(':memory:');
 db.exec(read('schema.sql'));
 db.exec('DROP TABLE users');
 const before = db.prepare("SELECT name,sql FROM sqlite_master WHERE name IN ('subscriptions','payments','apply_payment') ORDER BY name").all();
 db.exec(read('migrations/0001_users.sql'));
 db.exec(read('migrations/0001_users.sql'));
 const after = db.prepare("SELECT name,sql FROM sqlite_master WHERE name IN ('subscriptions','payments','apply_payment') ORDER BY name").all();
 assert.deepEqual(after, before);
 assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 0);
 db.close();
});

test('all four access states accumulate correctly and higher tiers expire independently', async () => {
 const {db,env}=fixture();const session=cookieFrom(await post(env,initData()));
 const ids=['sound-hunt','sound-train','phrase-builder','syllable-garden','sound-compare','sound-memory'];
 for(let tier=0;tier<=3;tier++){
  if(tier){db.prepare('INSERT INTO subscription_orders(order_id,telegram_id,tier,expires_at,checkout_id,paid) VALUES (?,?,?,?,?,1)').run('order'+tier,123456789,tier,current()+500,'test');db.prepare('INSERT INTO tier_payments VALUES (?,?,?,?,?)').run('charge'+tier,'order'+tier,123456789,tier,current()+500);}
  const res=await post(env,initData());assert.equal((await res.json()).tier,tier);
  for(let i=0;i<ids.length;i++)assert.equal((await getGame(env,'/games/'+ids[i]+'/index.html',session)).status,i<3||tier>=i-2?200:403,ids[i]+' at '+tier);
 }
 db.prepare('UPDATE tier_payments SET expires_at=? WHERE tier=3').run(current()-1);
 assert.equal((await (await post(env,initData())).json()).tier,2);
 assert.equal((await getGame(env,'/games/sound-memory/index.html',session)).status,403);
 db.close();
});

test('checkout is disabled by default; enabled test invoices use exact server prices and block overlap',async t=>{
 const {db,env}=fixture();const calls=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{calls.push(JSON.parse(options.body));return Response.json({ok:true,result:'https://example.invalid/invoice'});});
 const request=tier=>new Request('https://example.invalid/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:initData(),tier})});
 assert.equal((await subscribe({env,request:request(1)})).status,503);assert.equal(calls.length,0);
 env.PAYMENTS_ENABLED='true';
 assert.equal((await subscribe({env,request:request(0)})).status,400);
 for(const [tier,price] of [[1,200],[2,400],[3,600]]){
  assert.equal((await subscribe({env,request:request(tier)})).status,200);assert.equal(calls.at(-1).prices[0].amount,price);assert.equal(calls.at(-1).subscription_period,2592000);
  assert.equal((await subscribe({env,request:request(tier)})).status,409);
  db.exec('DELETE FROM subscription_orders');
 }
 db.close();
});

test('tier migration can be applied twice without changing legacy payments',()=>{
 const db=new DatabaseSync(':memory:');db.exec(read('schema.sql'));db.exec('DROP TABLE tier_payments; DROP TABLE subscription_orders');
 const original=db.prepare("SELECT sql FROM sqlite_master WHERE name='payments'").get().sql;
 db.exec(read('migrations/0002_subscription_tiers.sql'));db.exec(read('migrations/0002_subscription_tiers.sql'));
 assert.equal(db.prepare("SELECT sql FROM sqlite_master WHERE name='payments'").get().sql,original);db.close();
});

test('mock Telegram checkout validates tier/price and records recurring payments idempotently',async t=>{
 const {db,env}=fixture();env.PAYMENTS_ENABLED='true';env.WEBHOOK_SECRET='fake-webhook-test';const calls=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{calls.push({url,body:JSON.parse(options.body)});return Response.json({ok:true,result:'https://example.invalid/invoice'});});
 const request=new Request('https://example.invalid/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:initData(),tier:3})});
 assert.equal((await subscribe({env,request})).status,200);
 const payload=calls[0].body.payload;
 const dispatch=body=>webhook({env,request:new Request('https://example.invalid/api/webhook',{method:'POST',headers:{'Content-Type':'application/json','X-Telegram-Bot-Api-Secret-Token':env.WEBHOOK_SECRET},body:JSON.stringify(body)})});
 const q={id:'checkout-1',currency:'XTR',total_amount:600,invoice_payload:payload,from:{id:123456789}};
 await dispatch({pre_checkout_query:{...q,total_amount:400}});assert.equal(calls.at(-1).body.ok,false);
 await dispatch({pre_checkout_query:q});assert.equal(calls.at(-1).body.ok,true);
 const p={currency:'XTR',total_amount:600,invoice_payload:payload,is_recurring:true,is_first_recurring:true,subscription_expiration_date:current()+2592000,telegram_payment_charge_id:'fake-charge'};
 const message={from:{id:123456789},successful_payment:p};
 assert.equal((await dispatch({message:{...message,successful_payment:{...p,total_amount:200}}})).status,400);
 assert.equal((await dispatch({message})).status,200);assert.equal((await dispatch({message})).status,200);
 assert.equal(db.prepare('SELECT count(*) AS n FROM tier_payments').get().n,1);
 assert.equal((await (await post(env,initData())).json()).tier,3);
 db.close();
});

test('temporary demo release opens premium for authenticated accounts only and disables invoices', async () => {
 const {db,env}=fixture(); env.DEMO_FULL_ACCESS='true'; env.PAYMENTS_ENABLED='true';
 const r=await post(env,initData()); assert.equal(r.status,200); const body=await r.json();
 assert.equal(body.demoFullAccess,true); assert.equal(body.tier,0); assert.equal(body.paymentsEnabled,false);
 assert.equal((await getGame(env,'/games/sound-memory/index.html',cookieFrom(r))).status,200);
 assert.equal((await getGame(env,'/games/sound-memory/index.html',null)).status,403);
 assert.equal((await subscribe({env,request:new Request('https://example.invalid/api/subscribe',{method:'POST'})})).status,503);
 assert.equal(db.prepare('SELECT count(*) AS n FROM tier_payments').get().n,0); db.close();
});

const apiPost=(handler,env,id,extra={})=>handler({env,request:new Request('https://example.invalid/api/test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:initData(id),...extra})})});
test('only the configured Telegram account has administrator access and premium bypass',async()=>{const {db,env}=fixture();const owner=123456789,other=987654321;env.ADMIN_TELEGRAM_ID=String(owner);
 const a=await post(env,initData(owner)),b=await post(env,initData(other));assert.equal((await a.json()).isAdmin,true);assert.equal((await b.json()).isAdmin,false);
 assert.equal((await getGame(env,'/games/sound-memory/index.html',cookieFrom(a))).status,200);assert.equal((await getGame(env,'/games/sound-memory/index.html',cookieFrom(b))).status,403);
 assert.equal((await apiPost(admin,env,owner)).status,200);assert.equal((await apiPost(admin,env,other,{isAdmin:true,telegram_id:owner})).status,403);delete env.ADMIN_TELEGRAM_ID;assert.equal((await apiPost(admin,env,owner)).status,403);db.close();});
test('one like per account and game, safe retry, unlike is not dislike',async()=>{const {db,env}=fixture();const a=123456789,b=987654321;await post(env,initData(a));await post(env,initData(b));
 const gameId='sound-hunt';const set=(id,liked,extra={})=>apiPost(likes,env,id,{gameId,liked,...extra});
 assert.equal((await (await set(a,true)).json()).likes,1);assert.equal((await (await set(a,true)).json()).likes,1);assert.equal((await (await set(b,true)).json()).likes,2);
 assert.equal((await (await set(a,false)).json()).likes,1);assert.equal((await (await set(a,false)).json()).likes,1);assert.equal((await set(a,-1)).status,400);assert.equal((await set(a,true,{gameId:'unknown'})).status,400);
 const own=(await (await post(env,initData(b))).json()).games.find(g=>g.id===gameId);assert.equal(own.liked,true);assert.equal(own.likes,1);
 const stranger=(await (await post(env,initData(a))).json()).games.find(g=>g.id===gameId);assert.equal(stranger.liked,false);db.close();});

test('new Telegram accounts receive an isolated signed profile and exactly the free games without a subscription',async()=>{const {db,env}=fixture();env.DEMO_FULL_ACCESS='false';for(const id of [101001,101002,101003,101004,101005]){const r=await post(env,initData(id));assert.equal(r.status,200);const body=await r.json();assert.equal(body.ownTelegramId,String(id));assert.equal(body.profile.firstName,'Test');assert.equal(body.tier,0);assert.equal(body.isAdmin,false);assert.equal(body.games.filter(g=>g.access==='free'&&g.enabled).length,6);for(const g of body.games){assert.equal((await getGame(env,'/games/'+g.id+'/index.html',cookieFrom(r))).status,g.access==='free'?200:403);}}assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n,5);db.close();});
