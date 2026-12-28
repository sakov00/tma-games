import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {games} from '../functions/utils/games.ts';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const runtime=read('public/game-assets/dictionary.js')+'\n'+read('public/game-assets/game.js');
function node(tag='div',text=''){
 let own=text;const n={tag,className:'',children:[],style:{},disabled:false,attributes:{},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){own='';this.children=[...nodes];},setAttribute(key,value){this.attributes[key]=value;},focus(){},click(){if(!this.disabled)this.onclick?.();}};
 Object.defineProperty(n,'textContent',{get(){return own+this.children.map(n=>n.textContent).join('');},set(x){own=String(x);this.children=[];}});
 Object.defineProperty(n,'lastChild',{get(){return this.children.at(-1);}});
 n.classList={add(c){n.className+=' '+c;},remove(c){n.className=n.className.split(' ').filter(x=>x!==c).join('');},contains(c){return n.className.split(' ').includes(c);}};
 return n;
}
function boot(cfg){
 const nodes=Object.fromEntries(['game-data','play','title','stars','counter','bar'].map(id=>[id,node()]));
 nodes['game-data'].textContent=JSON.stringify(cfg);
 const find=(r,id)=>r.id===id?r:r.children.map(x=>find(x,id)).find(Boolean);
 const context=createContext({document:{getElementById:id=>nodes[id]||find(nodes.play,id),createElement:tag=>node(tag),createTextNode:text=>node('#text',text)},window:{},setTimeout:fn=>{fn();return 1;},clearTimeout(){}});
 runInContext('Math.random=()=>0.5',context);runInContext(runtime,context);
 return {nodes,context};
}
const findClass=(r,cls)=>r.classList.contains(cls)?r:r.children.map(x=>findClass(x,cls)).find(Boolean);
function config(game){const html=read('public/games/'+game.id+'/index.html');return JSON.parse(html.match(/<script type="application\/json" id="game-data">([\s\S]*?)<\/script>/)[1]);}
for(const g of games)test('complete '+g.id,()=>{
 const cfg=config(g);assert.equal(cfg.level,g.level);const {nodes,context}=boot(cfg);
 const root=nodes.play;assert.equal(nodes.title.textContent,g.name);
 if(cfg.mode==='memory'){
  const grid=findClass(root,'memory-grid');const cards=grid.children;let attempts=0;
  while(cards.some(b=>!b.disabled)&&attempts++<100){
   const closed=cards.filter(b=>!b.disabled);
   closed[0].click();const wanted=closed[0].textContent;
   // Try each other hidden card; a mismatch automatically closes both in this test clock.
   for(const b of closed.slice(1)){if(!closed[0].classList.contains('revealed'))closed[0].click();b.click();if(closed[0].disabled)break;}
  }
  assert.ok(cards.every(b=>b.disabled),'all pairs matched');
  findClass(root,'next').click();
 }else{
  const rounds=runInContext('rounds',context);
  for(const q of rounds){
   if(cfg.mode==='phrase'){
    for(const word of q.words){const tokens=findClass(root,'tokens');tokens.children.find(b=>b.textContent===word&&!b.disabled).click();}
   }else{
    const options=findClass(root,'answers').children.map(group=>group.children[0]);
    const right=typeof q.options[q.correct]==='string'?q.options[q.correct]:q.options[q.correct].text;
    const wrong=options.find(b=>!b.textContent.endsWith(right));wrong.click();assert.match(findClass(root,'game-feedback').textContent,/ещё/);
    options.find(b=>b.textContent.endsWith(right)).click();
   }
   findClass(root,'next').click();
  }
 }
 assert.ok(findClass(root,'finish'));assert.equal(nodes.bar.style.width,'100%');findClass(root,'restart').click();assert.ok(!findClass(root,'finish'));
 const size=['public/games/'+g.id+'/index.html','public/game-assets/game.js','public/game-assets/dictionary.js','public/game-assets/game.css','public/styles.css'].reduce((n,p)=>n+statSync(new URL('../'+p,import.meta.url)).size,0);assert.ok(size<5*1024*1024);
});

test('generated sessions vary across seeds and have valid unique answers',()=>{const c=createContext({});runInContext(read('public/game-assets/dictionary.js'),c);const make=runInContext('makeExercise',c);const seed=n=>()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};for(const g of games){const cfg=config(g);for(const target of [undefined,...g.sounds]){const data={...cfg,...(target?{target}:{})};const a=make(data,seed(1)),b=make(data,seed(987654));assert.notEqual(JSON.stringify(a),JSON.stringify(b),g.id);if(a.rounds){assert.ok(a.rounds.length>=4,g.id);for(const q of a.rounds){if(q.options){assert.ok(q.correct>=0&&q.correct<q.options.length);assert.equal(new Set(q.options.map(x=>typeof x==='string'?x:x.text)).size,q.options.length);}}}else assert.ok(a.pairs.length>=4);}}});

test('expanded vocabulary contains at least ten times the initial 115 unique Russian words',()=>{const c=createContext({});runInContext(read('public/game-assets/dictionary.js'),c);const words=runInContext('exerciseWords.map(x=>x.word)',c);assert.ok(words.length>=1150);assert.equal(new Set(words).size,words.length);assert.ok(words.every(x=>/^[а-яё]+$/u.test(x)));});
