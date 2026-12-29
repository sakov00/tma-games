import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
const script=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const viewportScript=readFileSync(new URL('../public/game-assets/game-shell.js',import.meta.url),'utf8');
const result={ok:true,tier:0,expiresAt:null,paymentsEnabled:false,plans:[{tier:1,title:'Старт',price:200},{tier:2,title:'Развитие',price:400},{tier:3,title:'Профи',price:600}],games:[{id:'sound-hunt',name:'Охота',icon:'🔎',enabled:true,access:'free',level:1,age:'under10',sounds:['Р'],description:'Найди звук'},{id:'sound-memory',name:'Пары',icon:'🧠',enabled:true,access:'premium',level:3,age:'10plus',sounds:['С','Ш'],description:'Найди пары'}]};
function client(responses,initData='fake-test',options={}){
 const calls=[];const element=()=>({textContent:'',value:'',hidden:false,style:{},dataset:{},children:[],replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},setAttribute(){},removeAttribute(){},focus(){},addEventListener(){},scrollIntoView(){this.scrolled=true;}});
 const nodes=Object.fromEntries(['retry','notice','status','filters','age-filters','tier-filters','search','count','game-results','pagination','view-catalog','view-parents','nav-catalog','nav-parents','access-filter','filter-count','plans','preview','preview-levels','profile','account-id','account-role','admin-panel','admin-refresh','admin-stats','sort','account-name','account-avatar','account-handle','account-subscription','account-expiry','account-access'].map(id=>[id,element()]));
 const webApp={initData,ready(){},expand(){},openInvoice(){throw Error('Real invoice forbidden');}};
 const window=options.lateSdk?{}:{Telegram:{WebApp:webApp}};
 const context=createContext({window,document:{getElementById:id=>nodes[id],createElement:element},location:{href:'',hostname:'example.invalid'},AbortController,fetch:async path=>{calls.push(path);assert.equal(path,'/api/auth');if(options.hang)return new Promise(()=>{});const item=responses.shift();assert.ok(item,'unexpected request');return new Response(JSON.stringify(item.body),{status:item.status});},setTimeout:(fn,ms)=>{if(ms<6000||options.hang)queueMicrotask(()=>{if(options.lateSdk)window.Telegram={WebApp:webApp};fn();});return 1;},clearTimeout(){},setInterval(){}});
 runInContext(script,context);return {calls,nodes,context,auth:()=>runInContext('auth()',context)};
}
const game=(c,id)=>c.nodes['game-results'].children.find(card=>card.dataset.gameId===id);
const play=c=>game(c,'sound-hunt').children[5];
test('transient errors retry, free demo opens and locked game cannot invoice',async()=>{
 const c=client([{status:503,body:{}},{status:200,body:result},{status:200,body:result}]);
 assert.equal(await c.auth(),0);assert.equal(c.calls.length,2);assert.equal(play(c).textContent,'Играть');assert.equal(play(c).disabled,false);
 const locked=game(c,'sound-memory').children[5];assert.equal(locked.textContent,'Нужен уровень 3');await locked.onclick();assert.equal(c.nodes['view-parents'].hidden,false);assert.equal(c.calls.length,2);
 runInContext("openView('catalog')",c.context);await play(c).onclick();assert.equal(c.context.location.href,'/games/sound-hunt/index.html');assert.equal(c.calls.length,3);
 runInContext("openView('parents')",c.context);assert.equal(c.nodes.plans.children.length,3);assert.ok(c.nodes.plans.children.every(p=>p.children[3].disabled));
});
test('401 does not retry automatically; a manual retry recovers',async()=>{
 const c=client([{status:401,body:{}},{status:200,body:result}]);await assert.rejects(c.auth(),/Telegram-бота/);assert.equal(c.calls.length,1);assert.equal(c.nodes.retry.hidden,false);
 c.nodes.retry.onclick();await c.auth();assert.equal(c.nodes.retry.hidden,true);assert.equal(play(c).disabled,false);
});
test('outside Telegram no empty credential is transmitted',async()=>{
 const c=client([],'');await assert.rejects(c.auth(),/Telegram-бота/);assert.equal(c.calls.length,0);assert.equal(c.nodes.retry.hidden,false);assert.match(c.nodes['game-results'].children[0].textContent,/Каталог недоступен/);
});
test('Telegram bridge arriving after app startup is detected',async()=>{const c=client([{status:200,body:result}],'fake-test',{lateSdk:true});assert.equal(await c.auth(),0);assert.equal(c.calls.length,1);assert.equal(play(c).disabled,false);});

test('fullscreen is requested once when the Telegram bridge loads and survives game navigation',()=>{
 const bridgeListeners={};
 const calls=[];
 const tg={
  initData:'fake-test',
  isFullscreen:false,
  ready(){calls.push('ready');},
  expand(){calls.push('expand');},
  isVersionAtLeast(version){return version==='8.0';},
  requestFullscreen(){calls.push('fullscreen');this.isFullscreen=true;},
  exitFullscreen(){calls.push('exit');this.isFullscreen=false;}
 };
 const window={addEventListener(){}};
 const sdk={addEventListener:(name,fn)=>{bridgeListeners[name]=fn;}};
 const document={getElementById:()=>null,querySelector:()=>sdk};
 runInContext(viewportScript,createContext({document,window}));
 window.Telegram={WebApp:tg};
 bridgeListeners.load();
 window.LogoViewport.sync();
 assert.deepEqual(calls,['ready','expand','fullscreen']);

 const back={setAttribute(){},addEventListener(name,fn){this[name]=fn;}};
 runInContext(viewportScript,createContext({document:{...document,getElementById:()=>back},window,URLSearchParams,location:{search:''}}));
 back.click?.();
 assert.equal(back.href,'/#catalog');
 assert.equal(tg.isFullscreen,true);
 assert.deepEqual(calls,['ready','expand','fullscreen','ready']);
});

test('old Telegram clients expand without requesting fullscreen',()=>{
 const calls=[];
 const tg={initData:'fake-test',ready(){calls.push('ready');},expand(){calls.push('expand');},isVersionAtLeast:()=>false,requestFullscreen(){calls.push('fullscreen');}};
 const window={Telegram:{WebApp:tg},addEventListener(){}};
 runInContext(viewportScript,createContext({document:{getElementById:()=>null,querySelector:()=>null},window}));
 assert.deepEqual(calls,['ready','expand']);
});
test('stalled authentication request times out even if fetch ignores abort',async()=>{const c=client([],'fake-test',{hang:true});await assert.rejects(c.auth(),/Auth timeout/);assert.equal(c.calls.length,3);assert.equal(c.nodes.retry.hidden,false);assert.match(c.nodes.status.textContent,/Нет связи/);assert.match(c.nodes['game-results'].children[0].textContent,/Каталог недоступен/);});
test('tier 3 unlocks the premium card; sound filters work',async()=>{
 const c=client([{status:200,body:{...result,tier:3,expiresAt:Math.floor(Date.now()/1000)+3600}}]);await c.auth();
 assert.equal(game(c,'sound-memory').children[5].textContent,'Играть');
 c.nodes.filters.children[1].onclick();assert.equal(c.nodes['game-results'].children.length,1);assert.equal(game(c,'sound-memory'),undefined);
});

test('launch demo unlocks premium without claiming a subscription',async()=>{
 const demo={...result,demoFullAccess:true}; const c=client([{status:200,body:demo},{status:200,body:demo}]);
 assert.equal(await c.auth(),0); const b=game(c,'sound-memory').children[5];
 assert.equal(b.disabled,false); await b.onclick(); assert.equal(c.context.location.href,'/games/sound-memory/index.html');
 runInContext("openView('parents')",c.context);assert.equal(c.nodes.plans.children.length,3);assert.ok(c.nodes.plans.children.every(p=>p.children[3].disabled));
});

test('profile shows signed identity, subscription separately from administrator access',async()=>{const owner={...result,isAdmin:true,profile:{firstName:'Тест',lastName:'Владелец',username:'owner_demo'},ownTelegramId:'123456789'};const c=client([{status:200,body:owner}]);await c.auth();assert.equal(c.nodes['account-name'].textContent,'Тест Владелец');assert.equal(c.nodes['account-subscription'].textContent,'Нет активной подписки');assert.equal(c.nodes['account-access'].textContent,'2 из 2');assert.equal(c.nodes['admin-panel'].hidden,false);const d=client([{status:200,body:{...result,tier:3,expiresAt:Math.floor(Date.now()/1000)+3600,profile:{firstName:'Другой'}}}]);await d.auth();assert.match(d.nodes['account-subscription'].textContent,/Профи/);assert.equal(d.nodes['admin-panel'].hidden,true);});

test('age and level controls filter the catalog independently',async()=>{const c=client([{status:200,body:{...result,games:result.games.map((g,i)=>({...g,age:i?'10plus':'under10'}))}}]);await c.auth();c.nodes['age-filters'].children[5].onclick();assert.equal(game(c,'sound-hunt'),undefined);assert.equal(game(c,'sound-memory').className,'game');c.nodes['tier-filters'].children[1].onclick();assert.equal(c.nodes['game-results'].children[0].className,'empty');});
test('catalog pages contain at most 12 cards and searching covers every page',async()=>{
 const catalog=Array.from({length:25},(_,i)=>({...result.games[0],id:'game-'+i,name:'Упражнение '+i}));
 const c=client([{status:200,body:{...result,games:catalog}}]);
 await c.auth();
 const grid=c.nodes['game-results'], pager=c.nodes.pagination;
 assert.equal(grid.children.length,12);
 assert.equal(pager.children[0].disabled,true);
 pager.children[2].onclick();
 assert.equal(grid.children[0].dataset.gameId,'game-12');
 pager.children[2].onclick();
 assert.equal(grid.children.length,1);
 assert.equal(pager.children[2].disabled,true);
 c.nodes.search.value='Упражнение 2';
 runInContext('resetCatalogPage()',c.context);
 assert.equal(grid.children[0].dataset.gameId,'game-2');
 assert.equal(grid.children.length,6);
 assert.equal(pager.hidden,true);
});
