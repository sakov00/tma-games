import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync,readdirSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {games, gameFamilies, gameMetadata} from '../functions/utils/games.ts';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const webp=(file,label)=>{
 const data=readFileSync(new URL('../'+file,import.meta.url));
 assert.equal(data.toString('ascii',0,4),'RIFF',label);
 assert.equal(data.toString('ascii',8,12),'WEBP',label);
};

test('each game has a distinct title and description, with cumulative access by tier',()=>{
 for(const field of ['name','description']){
  assert.equal(new Set(games.map(game=>game[field])).size,186);
 }
 for(const [tier,count] of [6,66,126,186].entries()){
  assert.equal(games.filter(game=>game.access==='free'||game.level<=tier).length,count);
 }
});
const runtime=['missions','dictionary','art','extra-exercises','activities','game'].map(name=>read('public/game-assets/'+name+'.js')).join('\n');
function node(tag='div',text=''){
 let own=text;const n={tag,className:'',children:[],style:{},disabled:false,attributes:{},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){own='';this.children=[...nodes];},setAttribute(key,value){this.attributes[key]=value;},focus(){},click(){if(!this.disabled)this.onclick?.();}};
 n.addEventListener=()=>{};
 n.style.setProperty=(key,value)=>{n.style[key]=value;};
 Object.defineProperty(n,'firstElementChild',{get(){return this.children[0];}});
 Object.defineProperty(n,'textContent',{get(){return own+this.children.map(n=>n.textContent).join('');},set(x){own=String(x);this.children=[];}});
 Object.defineProperty(n,'lastChild',{get(){return this.children.at(-1);}});
 n.classList={add(c){n.className+=' '+c;},remove(c){n.className=n.className.split(' ').filter(x=>x!==c).join('');},contains(c){return n.className.split(' ').includes(c);},toggle(c,on){if(on&&!this.contains(c))this.add(c);else if(!on)this.remove(c);}};
 return n;
}
function boot(cfg){
 const nodes=Object.fromEntries(['game-data','play','title','stars','counter','bar','word-mode','panel'].map(id=>[id,node()]));nodes.panel.prepend=(...items)=>nodes.panel.children.unshift(...items);
 nodes['game-data'].textContent=JSON.stringify(cfg);
 const find=(r,id)=>r.id===id?r:r.children.map(x=>find(x,id)).find(Boolean);
 let frame,time=0;
 const context=createContext({document:{getElementById:id=>nodes[id]||find(nodes.play,id),querySelector:selector=>selector==='.game-panel'?nodes.panel:null,createElement:tag=>node(tag),createTextNode:text=>node('#text',text)},window:{},setTimeout:fn=>{fn();return 1;},clearTimeout(){},requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame(){frame=null;}});
 runInContext('Math.random=()=>0.5',context);runInContext(runtime,context);
 return {nodes,context,stepFrame(){frame?.(time+=50);}};
}
const findClass=(r,cls)=>r.classList.contains(cls)?r:r.children.map(x=>findClass(x,cls)).find(Boolean);
function config(game){const html=read('public/games/'+game.id+'/index.html');return JSON.parse(html.match(/<script type="application\/json" id="game-data">([\s\S]*?)<\/script>/)[1]);}
test('all 126 original games have a distinct playable scene and a valid raster prop',()=>{
 const entries=runInContext(read('public/game-assets/scenarios.js')+'\nlegacyScenarios',createContext({}));
 const old=games.filter(game=>config(game).mode!=='play');
 assert.equal(old.length,126);
 assert.deepEqual(Object.keys(entries).toSorted(),old.map(game=>game.id).toSorted());
 const actions=new Set(['cargo','wagon','stage','album','evidence','launch','grow','join','route','stamp','switch','winch','gate','recipe','scan','trail','film','restore']);
 const titles=new Set();
 for(const game of games){
  const html=read('public/games/'+game.id+'/index.html');
  if(!entries[game.id]){
   assert.doesNotMatch(html,/\/game-assets\/scenario-play\.js/);
   continue;
  }
  const [action,title,targets,ending,icon]=entries[game.id];
  assert.ok(actions.has(action)&&title&&ending,game.id);
  assert.ok(targets.split(' / ').length>=(action==='route'?3:2),game.id);
  webp('public/game-assets/play-art/props/'+icon+'.webp',game.id);
  assert.match(html,/\/game-assets\/scenarios\.js/);
  assert.match(html,/\/game-assets\/scenario-play\.js/);
  assert.match(html,/\/game-assets\/scenario\.css/);
  titles.add(title);
 }
 assert.equal(titles.size,126);
});
test('all games use the catalog family and each family has two complete new game configs',()=>{
 assert.equal(Object.keys(gameFamilies).length,30);
 const additions=new Map(Object.keys(gameFamilies).map(family=>[family,0]));
 const types=new Set(['audio','one','listen','sort','dress','fill','swap','build','scene','recall','pairs','draw','route','queue','hidden','dials','rhythm','count','evidence']);
 const assigned=new Set();
 for(const game of games){
  const {family,familyName}=gameMetadata(game);
  assert.ok(family&&familyName,game.id);
  assigned.add(family);
  const cfg=config(game);
  assert.equal(cfg.family,family,game.id);
  assert.equal(cfg.familyName,familyName,game.id);
  const html=read('public/games/'+game.id+'/index.html');
  assert.match(html,/\/game-assets\/play\.js/);
  assert.match(html,/\/game-assets\/play\.css/);
  webp('public/game-assets/play-art/'+family+'.webp',family);
  if(cfg.mode!=='play')continue;
  assert.equal(cfg.name,game.name);
  assert.ok(cfg.plays.length>=2&&cfg.finale,game.id);
  for(const [type,prompt,answer] of cfg.plays){
   assert.ok(types.has(type)&&prompt&&answer,game.id);
  }
  additions.set(family,additions.get(family)+1);
 }
 assert.equal(assigned.size,30);
 assert.ok([...additions.values()].every(count=>count===2));
});
for(const g of games.filter(game=>config(game).mode!=='play'))test('complete '+g.id,()=>{
 const cfg=config(g);assert.equal(cfg.level,g.level);const {nodes,context,stepFrame}=boot(cfg);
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
   if(cfg.mode==='mission'){
    solveMission(root, cfg, q);
   }else if(q.words){
    if(cfg.id==='picture-sequence'){
     findClass(root,'round-playfield').children.find(b=>b.textContent==='Запомнил порядок').click();
    }
    for(const word of q.words){const tokens=findClass(root,'tokens');tokens.children.find(b=>b.textContent===word&&!b.disabled).click();}
   }else{
    solveActivity(root,q,stepFrame);
   }
   if(cfg.route){
    findClass(root,'next').click();
    solveMap(root,cfg.route);
   }
   findClass(root,'next').click();
  }
 }
 assert.ok(findClass(root,'finish'));assert.equal(nodes.bar.style.width,'100%');findClass(root,'restart').click();assert.ok(!findClass(root,'finish'));
 const artFiles=readdirSync(new URL('../public/game-assets/art/',import.meta.url)).map(name=>'public/game-assets/art/'+name);
 const size=['public/games/'+g.id+'/index.html','public/game-assets/game.js','public/game-assets/dictionary.js','public/game-assets/game.css','public/styles.css','public/game-assets/art.js','public/game-assets/illustrated.css','public/game-assets/expanded.css','public/game-assets/extra-exercises.js','public/game-assets/feedback.js',...artFiles].reduce((n,p)=>n+statSync(new URL('../'+p,import.meta.url)).size,0);assert.ok(size<5*1024*1024);
});

function solveActivity(root,q,stepFrame){
 if(q.chain){
  const slots=findClass(root,'chain-board').children;
  const tiles=findClass(root,'chain-rack').children;
  const first=q.chain.gaps[0];
  tiles.find(tile=>tile.textContent!==q.chain.sequence[first]).click();
  slots[first].click();
  assert.match(findClass(root,'activity-status').textContent,/ещё/);
  assert.equal(slots[first].disabled,false);
  for(const index of q.chain.gaps){
   tiles.find(tile=>!tile.disabled&&tile.textContent===q.chain.sequence[index]).click();
   slots[index].click();
   assert.equal(slots[index].disabled,true);
  }
  return;
 }
 const expected=q.options[q.correct];
 const answer=typeof expected==='string'?expected:expected.text;
 const activity=findClass(root,'activity');
 assert.ok(activity);
 if(activity.classList.contains('activity-count')){
  const [remove,add,check]=findClass(activity,'count-controls').children;
  assert.ok(remove.disabled);
  check.click();
  assert.match(findClass(activity,'activity-status').textContent,/ещё/);
  for(let i=0;i<Number(answer);i++)add.click();
  check.click();
  assert.ok(check.disabled);
 }else if(activity.classList.contains('activity-race')){
  const carLanes=findClass(activity,'race-controls').children;
  const road=findClass(activity,'race-checkpoint');
  const stage=findClass(activity,'activity-counter');
  const toggle=activity.children.find(child=>child.textContent==='Начать рейс');
  carLanes[road.children.findIndex(item=>item.textContent==='🚧')].click();
  toggle.click();
  for(let i=0;i<75;i++)stepFrame();
  assert.match(findClass(activity,'activity-status').textContent,/ещё/);
  for(let checkpoint=0;checkpoint<3;checkpoint++){
   const label=stage.textContent;
   const lane=road.children.findIndex(item=>checkpoint===1?item.textContent===answer:item.textContent!=='🚧');
   assert.ok(lane>=0);
   carLanes[lane].click();
   for(let i=0;i<80&&stage.textContent===label&&!toggle.disabled;i++)stepFrame();
  }
  assert.equal(toggle.disabled,true);
 }else if(activity.classList.contains('activity-sort')){
  const cards=findClass(root,'cargo-deck').children;
  const [yes,no]=findClass(root,'cargo-bins').children;
  const correct=cards.find(card=>card.textContent===answer);
  correct.click();
  no.click();
  assert.match(findClass(root,'activity-status').textContent,/ещё/);
  yes.click();
  for(const card of cards.filter(card=>!card.disabled)){card.click();no.click();}
 }else if(activity.classList.contains('activity-catch')){
  const [pause,grab]=findClass(activity,'catch-controls').children;
  pause.click();
  grab.click();
  assert.match(findClass(root,'activity-status').textContent,/ещё/);
  const target=findClass(activity,'catch-object');
  const lane=findClass(activity,'catch-lane');
  for(let i=0;i<2000&&!grab.disabled;i++){
   stepFrame();
   if(target.textContent===answer&&lane.classList.contains('catch-ready'))grab.click();
  }
  assert.equal(grab.disabled,true);
 }else{
  const stations=findClass(activity,'drive-stations').children;
  const destination=stations.findIndex(item=>item.textContent===answer);
  assert.ok(destination>=0);
  const [left,up,down,right]=findClass(activity,'drive-controls').children;
  const load=activity.children.find(child=>child.textContent==='Забрать груз');
  down.click();down.click();
  if(destination!==0){load.click();assert.match(findClass(root,'activity-status').textContent,/ещё/);}
  for(let i=0;i<destination;i++)right.click();
  load.click();
  for(let i=0;i<destination;i++)left.click();
  up.click();up.click();
  assert.equal(up.disabled,true);
 }
}

test('generated sessions vary across seeds and have valid unique answers',()=>{const c=createContext({});runInContext(read('public/game-assets/dictionary.js')+'\n'+read('public/game-assets/extra-exercises.js'),c);const make=runInContext('makeExercise',c);const seed=n=>()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};for(const g of games.filter(game=>config(game).mode!=='play')){const cfg=config(g);for(const target of [undefined,...g.sounds]){const data={...cfg,...(target?{target}:{})};const a=make(data,seed(1)),b=make(data,seed(987654));assert.notEqual(JSON.stringify(a),JSON.stringify(b),g.id);if(a.rounds){assert.ok(a.rounds.length>=4,g.id);for(const q of a.rounds){if(q.options){assert.ok(q.correct>=0&&q.correct<q.options.length);assert.equal(new Set(q.options.map(x=>typeof x==='string'?x:x.text)).size,q.options.length);}}}else assert.ok(a.pairs.length>=4);}}});

test('expanded vocabulary contains at least ten times the initial 115 unique Russian words',()=>{const c=createContext({});runInContext(read('public/game-assets/dictionary.js'),c);const words=runInContext('exerciseWords.map(x=>x.word)',c);assert.ok(words.length>=5000);assert.equal(new Set(words).size,words.length);assert.ok(words.every(x=>/^[а-яё]+$/u.test(x)));});

test('checked word forms preserve lemmas, correct consonant spelling and irregular conjugations',()=>{
 const c=createContext({});runInContext(read('public/game-assets/dictionary.js'),c);
 const words=runInContext('exerciseWords',c),byWord=new Map(words.map(x=>[x.word,x]));
 for(const x of words.filter(x=>x.practiceForm)){assert.notEqual(x.word,x.lemma);assert.ok(byWord.has(x.lemma),x.word);}
 for(const [form,lemma] of [['лёгкие','лёгкий'],['клёнового','клёновый'],['синяя','синий'],['ищу','искать'],['ждёшь','ждать'],['жую','жевать'],['путешествую','путешествовать'],['передаёте','передавать']])assert.equal(byWord.get(form)?.lemma,lemma,form);
 for(const word of ['лёгкые','лёгкых','искаю','ждаю','пробоваю','путешествоваю','кленовый'])assert.ok(!byWord.has(word),word);
});

test('configured target, position, picture source and count are respected by collection games',()=>{
 const c=createContext({});runInContext(read('public/game-assets/dictionary.js')+'\n'+read('public/game-assets/art.js')+'\n'+read('public/game-assets/extra-exercises.js'),c);
 const make=runInContext('makeExercise',c),cards=new Set(runInContext('speechGameArt.words',c));
 for(const position of ['start','middle','end']){
  const {rounds}=make({id:'harvest',mechanic:'target-collect',target:'Р',settings:{position,count:15,mode:'picture',difficulty:'easy'}});
  assert.equal(rounds.length,15);for(const q of rounds){const word=q.options[q.correct].text;assert.ok(cards.has(word));assert.equal(q.options.length,2);assert.ok(position==='start'?word.startsWith('р'):position==='end'?word.endsWith('р'):word.slice(1,-1).includes('р'));}
 }
});

test('illustrated cards exist and every target generates distinct playable tasks',()=>{
 const c=createContext({});runInContext(read('public/game-assets/dictionary.js')+'\n'+read('public/game-assets/art.js'),c);
 const art=runInContext('speechGameArt.words.map(w=>[w,speechGameArt.source(w)])',c);
 const terms=runInContext('speechGameArt.terms.map(w=>[w,speechGameArt.source(w)])',c);
 assert.equal(new Set(terms.map(([,path])=>path)).size,1000);
 for(const [word,path] of terms){
  if(path.endsWith('.webp'))webp('public'+path,word);
  else {
   assert.match(path,/\.jpg$/,word);
   assert.equal(readFileSync(new URL('../public'+path,import.meta.url)).readUInt16BE(0),0xffd8,word);
  }
 }
 const dictionary=runInContext('new Set(exerciseWords.map(x=>x.word))',c);
 for(const [word] of art)assert.ok(dictionary.has(word),word);
 for(const id of ['sound-hunt','sound-train'])for(const target of ['Р','Л','С','Ш','З','Ж','Ч','Ц']){
  const {nodes,context}=boot({...config(games.find(g=>g.id===id)),target});
  const tasks=runInContext('rounds',context);assert.ok(tasks.length>=4,id+target);
  for(const q of tasks){if(id==='sound-hunt'){for(const o of q.options)assert.ok(art.some(([w])=>w===o.text));}else assert.ok(art.some(([w])=>w===q.cueArt));}
  nodes['word-mode'].click();assert.equal(runInContext('cfg.pictureWords',context),undefined);assert.equal(nodes['word-mode'].textContent,'Все слова');nodes['word-mode'].click();assert.equal(runInContext('cfg.pictureWords.length',context),art.length);
 }
});

test('186 games have the required free, paid and age distribution',()=>{assert.equal(games.length,186);assert.equal(new Set(games.map(g=>g.id)).size,186);for(const age of ['under10','10plus']){assert.equal(games.filter(g=>g.access==='free'&&g.age===age).length,3);for(const level of [1,2,3])assert.equal(games.filter(g=>g.access==='premium'&&g.age===age&&g.level===level).length,30);}for(const level of [1,2,3])assert.equal(games.filter(g=>g.access==='free'&&g.level===level).length,2);const art=read('public/game-assets/art.js');const c=createContext({});runInContext(art,c);for(const g of games){assert.ok(runInContext('speechGameArt.source('+JSON.stringify(g.cover)+')',c),g.id);const cfg=config(g);assert.equal(cfg.age,g.age);assert.equal(cfg.cover,g.cover);}});

test('all 186 catalog entries have unique, lightweight thematic JPEG artwork',()=>{const c=createContext({});runInContext(read('public/game-assets/art.js'),c);const paths=games.map(g=>runInContext('speechGameArt.cover('+JSON.stringify(g.id)+')',c));assert.equal(new Set(paths).size,186);for(const path of paths){assert.ok(path.startsWith('/game-assets/'));const data=readFileSync(new URL('../public'+path,import.meta.url));assert.equal(data.readUInt16BE(0),0xffd8,path);assert.ok(data.length<300*1024,path);}assert.ok(paths.reduce((sum,p)=>sum+statSync(new URL('../public'+p,import.meta.url)).size,0)<5*1024*1024);});

test('all 186 games use the same visual stylesheet and complete, uncropped thematic art',()=>{const css=read('public/game-assets/illustrated.css');const expanded=read('public/game-assets/expanded.css');assert.match(css,/background:var\(--scene-bg\) center \/ contain no-repeat/);assert.match(expanded,/\.game-theme-art\{[^}]*object-fit:contain/);for(const g of games){const html=read(`public/games/${g.id}/index.html`);assert.ok(html.includes(`<body data-game="${g.id}"`),g.id);assert.ok(html.indexOf('/game-assets/illustrated.css')>html.indexOf('/game-assets/game.css'),g.id);assert.ok(html.indexOf('/game-assets/expanded.css')>html.indexOf('/game-assets/illustrated.css'),g.id);const {nodes,context}=boot(config(g));if(['sound-hunt','sound-train','phrase-builder'].includes(g.id)){assert.ok(findClass(nodes.play,'scene'),g.id);}else{const theme=findClass(nodes.panel,'game-theme');assert.ok(theme,g.id);const image=theme.children[0];assert.equal(image.tag,'img');assert.equal(image.src,runInContext('speechGameArt.cover(cfg.id)',context),g.id);assert.equal(image.alt,'');}}});

test('all thematic banners are panoramic and displayed at the full available width',()=>{
 const c=createContext({});runInContext(read('public/game-assets/art.js'),c);
 for(const g of games){
  const path=runInContext('speechGameArt.cover('+JSON.stringify(g.id)+')',c);
  const data=readFileSync(new URL('../public'+path,import.meta.url));let width=0,height=0;
  for(let offset=2;offset+8<data.length;){
   assert.equal(data[offset],255,path);const marker=data[offset+1];
   if([0xc0,0xc1,0xc2].includes(marker)){height=data.readUInt16BE(offset+5);width=data.readUInt16BE(offset+7);break;}
   if(marker===0xda||marker===0xd9)break;offset+=2+data.readUInt16BE(offset+2);
  }
  assert.ok(width>=500&&height>0&&Math.abs(width/height-3)<0.12,`${path}: ${width}×${height}`);
 }
 const css=read('public/game-assets/expanded.css');assert.match(css,/\.game-theme\{[^}]*width:100%;height:auto;aspect-ratio:3\/1/);assert.match(css,/\.game-theme-art\{[^}]*width:100%;height:auto;[^}]*object-fit:contain/);
});
function solveMission(root, cfg, q) {
 const type = cfg.mechanic;
 if (cfg.level === 3) return solveMap(root, type);
 const board = findClass(root, 'mission-board');
 const buttons = board.children;
 const word = q.word.split(':').at(-1).toUpperCase();
 if (type === 'pairs') {
  while (buttons.some(b => !b.disabled)) {
   const closed = buttons.filter(b => !b.disabled);
   for (const other of closed.slice(1)) {
    closed[0].click();
    other.click();
    if (closed[0].disabled) break;
   }
   assert.ok(closed[0].disabled);
  }
 } else if (type === 'swap') {
  for (const [i, ch] of [...word].entries()) {
   if (buttons[i].textContent === ch) continue;
   buttons[i].click();
   buttons.find((b,j) => j > i && b.textContent === ch).click();
  }
 } else if (type === 'dial') {
  buttons.forEach((b,i) => {
   for (let j = 0; j < 5 && b.textContent !== word[i]; j++) b.click();
  });
 } else if (type === 'trail') {
  function search(path) {
   if (path.length === word.length) return path;
   for (const [index,b] of buttons.entries()) {
    if (path.includes(index) || b.textContent !== word[path.length]) continue;
    const last = path.at(-1);
    if (last !== undefined && Math.abs(last%4-index%4)+Math.abs((last>>2)-(index>>2)) !== 1) continue;
    const result = search([...path,index]);
    if (result) return result;
   }
  }
  for (const index of search([])) buttons[index].click();
 } else {
  if (type === 'flash') findClass(root,'mission-controls').children.find(b => b.textContent === 'Запомнил').click();
  const slots = findClass(root,'mission').lastChild;
  for (const [i, ch] of [...word].entries()) {
   if (slots.textContent[i] !== '＿') continue;
   buttons.find(b => b.textContent === ch && !b.disabled).click();
  }
 }
 assert.ok(findClass(root,'mission-won'), cfg.id);
}

function solveMap(root, type) {
 const cells = findClass(root,'mission-grid').children;
 const controls = findClass(root,'mission-controls').children;
 const click = text => controls.find(b => b.textContent === text).click();
 for (let step = 0; step < 160; step++) {
  if (findClass(root,'mission-won')) return;
  if (type === 'fog') click('Карта');
  const start = cells.findIndex(b => b.classList.contains('hero'));
  const target = findClass(root,'mission-route').textContent.split(' · ')[1].trim();
  const queue = [[start]];
  const seen = new Set([start]);
  let path;
  while (queue.length) {
   const candidate = queue.shift();
   const pos = candidate.at(-1);
   if ([target,'🔑'].includes(cells[pos].textContent)) { path = candidate; break; }
   for (const next of [pos-5,pos+5,pos-1,pos+1]) {
    if (seen.has(next) || !cells[next] || Math.abs(next%5-pos%5)>1 || cells[next].classList.contains('obstacle')) continue;
    seen.add(next);
    queue.push([...candidate,next]);
   }
  }
  assert.ok(path, target);
  if (cells[path[1]].classList.contains('closed')) click('Ждать');
  cells[path[1]].click();
  if (type === 'code') click('Пуск');
 }
 assert.fail('Map did not finish: '+type);
}
