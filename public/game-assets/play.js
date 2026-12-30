// Rounds shared by the illustrated catalogue. Game state and cabinet saves live in game.js.
const cataloguePlay = (() => {
 let raceRun=-1,raceLives=3;
 const split = value => Array.isArray(value)?value:value?value.split(','):[];
 const fields = value => split(value).map(term => term.split('~'));
 const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const artURL = family => '/game-assets/play-art/'+family+'.webp';
 const tone = (kind, message, status) => {
  if(kind==='miss') mistakes++;
  window.LogoFeedback?.answer(kind!=='miss');
  status.textContent=message;
 };

 function visual(family, className='play-backdrop') {
  const image=e('img',className);
  image.src=artURL(family);
  image.alt='';
  image.draggable=false;
  return image;
 }
 function addPicture(target, word) {
  if(cfg.settings?.mode==='text') return;
  const asset=picture(word,'play-picture')||picture(word.split(' ').at(-1),'play-picture');
  if(asset)target.append(asset);
 }
 function card(label, action, {image=true,caption=true}={}) {
  const tile=button('play-card','',action);
  if(image)addPicture(tile,label);
  if(!tile.children.length||caption)tile.append(e('span','',label));
  tile.setAttribute('aria-label',label);
  return tile;
 }
 function controls(parent,...items) {
  const row=e('div','play-controls');
  row.append(...items);
  parent.append(row);
  return row;
 }
 function panel(area, label) {
  const box=e('div','play-work');
  if(label)box.append(e('p','play-rule',label));
  area.append(box);
  return box;
 }
 function tileRack(items, parent, select, dropTargets=[], onDrop) {
  const rack=e('div','play-rack');
  const tiles=shuffle(items).map((value,index)=>{
   const tile=card(Array.isArray(value)?value[0]:value,()=>select(value,tile,index));
   if(dropTargets.length)connectTileDrag(tile,dropTargets,target=>onDrop(value,tile,target,index));
   rack.append(tile);
   return tile;
  });
  parent.append(rack);
  return tiles;
 }
 function sayOrShow(word, parent) {
  const reveal=e('span','play-spoken');
  const canSpeak='speechSynthesis' in window&&window.LogoFeedback?.canSpeak?.()!==false;
  if(canSpeak)parent.append(button('listen','🔊 Слушать',()=>say(word)));
  const show=button('activity-control','Показать слово',()=>{
   reveal.textContent=word;
   show.disabled=true;
  });
  if(canSpeak)parent.append(show);
  else reveal.textContent=word;
  parent.append(reveal);
 }
 function rounds(config,randomize=true) {
  const authored=config.plays;
  const count=Math.max(1,Math.min(30,Number(config.settings?.count)||authored.length));
  const selected=config.settings?.sound;
  const letter=selected?.toLowerCase();
  const filtered=letter&&authored.filter(row=>{
   if(row[0]==='audio'||row[0]==='listen')return row[2].toLowerCase().includes(letter);
   if(row[0]==='dress')return fields(row[2]).some(([label])=>label.toLowerCase().includes(letter));
   return false;
  });
  const items=filtered?.length?filtered:authored;
  const order=randomize?shuffle(items):items;
  return Array.from({length:count},(_,index)=>({prompt:order[index%order.length][1],play:order[index%order.length]}));
 }
 function render(entry,container,complete) {
  const [type,,first,second,third]=entry;
  const area=e('section','play-stage play-'+cfg.family);
  area.setAttribute('data-family',cfg.family);
  if(!playableStage)area.append(visual(cfg.family));
  const work=e('div','play-interaction');
  const status=e('p','play-status');
  status.setAttribute('role','status');
  const context={
   area:work,stage:area,status,
   miss:message=>{
    tone('miss',message||'Попробуй ещё.',status);
    area.classList.remove('play-complete');
    area.classList.add('play-miss');
    if(!reduced())status.animate?.([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:190});
   },
   win:message=>{
    if(locked)return;
    locked=true;
    area.classList.remove('play-miss');
    area.classList.add('play-complete');
    for(const element of work.querySelectorAll('button'))element.disabled=true;
    tone('win',message,status);
    if(!playableStage||reduced())complete();
    else timer=setTimeout(complete,520);
   }
  };
  area.append(work,status);
  container.append(area);
  const handlers={
   audio:()=>choice(context,first,split(second)),
   one:()=>choice(context,first,split(second)),
   'text-choice':()=>choice(context,first,split(second),false,true),
   listen:()=>choice(context,first,split(second),true),
   sort:()=>place(context,split(first),fields(second)),
   dress:()=>dress(context,fields(first),fields(second)),
   fill:()=>fill(context,first,second,split(third)),
   swap:()=>exchange(context,first,second),
   build:()=>order(context,split(first),split(second)),
   scene:()=>order(context,split(first),split(second),true),
   recall:()=>remember(context,first,split(second)),
   pairs:()=>pairs(context,fields(first)),
   draw:()=>path(context,first.includes(',')?split(first):[...first]),
   route:()=>path(context,split(first),true),
   queue:()=>queue(context,split(first),split(second)),
   hidden:()=>hidden(context,first,split(second)),
   dials:()=>dials(context,first),
   rhythm:()=>count(context,first,Number(second),true),
   count:()=>count(context,first,Number(second)),
   evidence:()=>evidence(context,first,split(second),split(third))
  };
  handlers[type]();
 }

 function choice({area,stage,status,miss,win},answer,wrong,auditory=false,withoutArt=false) {
  const family=cfg.family;
  const box=panel(area);
  if(auditory)sayOrShow(answer,box);
  const choices=shuffle([answer,...wrong]);
  const label={
   belt:'Переведи стрелку на подходящий груз.',
   aim:'Наведи захват и нажми «Поймать».',
   race:'Выбери дорожку перед препятствием.',
   crane:'Наведи кран и опусти захват.',
   delivery:'Укажи причал и довези груз.',
   locks:'Выбери табличку нужной двери.',
   switch:'Переведи переключатель и проверь результат.'
  }[family]||'Выбери подходящую карточку.';
  box.append(e('p','play-rule',label));
  const track=e('div','play-track');
  const actor=e('span','play-actor');
  if(family==='race'){
   const vehicle=e('img','play-picture');
   vehicle.src='/game-assets/play-art/vehicle.webp';
   vehicle.alt='';
   actor.append(vehicle);
  }else actor.append(picture(cfg.cover,'play-picture')||e('span','',cfg.icon||'◆'));
  track.append(actor);
  const landscape=['race','crane','delivery','aim','belt'].includes(family);
  if(landscape)box.append(track);
  const lifeline=e('p','play-life');
  let lane=-1, travelling=false;
  if(family==='race'){
   if(raceRun!==runId){raceRun=runId;raceLives=3;}
   lifeline.textContent='Жизни: '+raceLives+' из 3';
   box.append(lifeline);
  }
  function steer(index) {
   lane=index;
   actor.style.setProperty('--play-lane',String((index+.5)/choices.length*100)+'%');
   actor.style.setProperty('--play-gap',String(50-(index+.5)/choices.length*100)+'%');
   buttons.forEach((item,i)=>item.setAttribute('aria-pressed',String(i===index)));
  }
  const buttons=choices.map((term,index)=>card(term,()=>{
   if(travelling)return;
   steer(index);
   if(!['aim','crane','delivery','switch'].includes(family))resolve();
   else status.textContent='Выбрано: '+term;
  },{caption:!auditory,image:!withoutArt}));
  if(landscape)track.addEventListener('pointerdown',event=>{
   if(locked||travelling||family==='race'||family==='belt')return;
   const bounds=track.getBoundingClientRect();
   const index=Math.max(0,Math.min(choices.length-1,Math.floor((event.clientX-bounds.left)/bounds.width*choices.length)));
   buttons[index].click();
  });
  function resolve() {
   if(lane===-1||travelling){
    if(lane===-1)status.textContent='Сначала выбери направление.';
    return;
   }
   if(choices[lane]!==answer){
    if(family==='race'){
     raceLives--;
     if(raceLives===0){
      lifeline.textContent='Контрольная точка · жизни восстановлены';
      raceLives=3;
     }else lifeline.textContent='Жизни: '+raceLives+' из 3';
    }
    miss('Этот вариант не подходит. Попробуй ещё.');
    return;
   }
   travelling=true;
   stage.classList.add('play-action');
   const finish=()=>win(({race:'Препятствие пройдено!',crane:'Груз перенесён.',delivery:'Доставлено.',locks:'Дверь открыта.'})[family]||'Готово: '+answer);
   if(reduced()||!landscape)finish();
   else timer=setTimeout(finish,420);
  }
  const steering=controls(box,...buttons);
  if(landscape)steering.addEventListener('keydown',event=>{
   if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
   const index=buttons.indexOf(event.target);
   if(index===-1)return;
   const next=buttons[index+(event.key==='ArrowRight'?1:-1)];
   if(!next)return;
   event.preventDefault();
   next.focus();
  });
  if(['aim','crane','delivery','switch'].includes(family)){
   const trigger=button('activity-control',{aim:'Поймать',crane:'Опустить захват',delivery:'Доставить',switch:'Переключить'}[family],resolve);
   controls(box,trigger);
   const target={bin:trigger};
   buttons.forEach((card,index)=>{
    card.classList.add('play-action-card');
    connectTileDrag(card,[target],()=>{
     if(travelling)return;
     steer(index);
     resolve();
    });
   });
  }
 }

 function place({area,status,miss,win},bins,items) {
  const box=panel(area,'Выбери карточку и место или перетащи её.');
  const destinations=e('div','play-bins'+(cfg.family==='space'?' play-space-board':''));
  const targets=bins.map((label,index)=>{
   const bin=button('play-bin',label,()=>{if(selected)drop(selected.value,selected.tile,index);});
   if(cfg.family==='space')bin.dataset.position=label.startsWith('под')?'under':label.startsWith('на ')?'on':'near';
   destinations.append(bin);
   return {bin,index};
  });
  box.append(destinations);
  let selected, placed=0;
  tileRack(items,box,(value,tile)=>{
   selected?.tile.classList.remove('play-selected');
   selected={value,tile};
   tile.classList.add('play-selected');
   status.textContent='Выбрано: '+value[0];
  },targets,(value,tile,target)=>drop(value,tile,target.index));
  function drop(value,tile,index) {
   if(tile.disabled||locked)return;
   if(Number(value[1])!==index){miss('Эта карточка подходит к другому месту.');return;}
   if(selected?.tile===tile)selected=null;
   tile.disabled=true;
   tile.classList.remove('play-selected');
   tile.classList.add('play-placed');
   targets[index].bin.append(e('span','play-receipt',value[0]));
   placed++;
   status.textContent=placed+' из '+items.length;
   if(placed===items.length)win(cfg.family==='recipe'?'Заказ собран и передан.':'Все карточки на своих местах.');
  }
 }

 function dress({area,status,miss,win},wanted,extras) {
  const box=panel(area,'Примерь вещи и покажи готовый наряд.');
  const wardrobe=e('div','play-wardrobe');
  const hero=e('div','play-avatar');
  const base=e('img','play-avatar-base');
  base.src='/game-assets/play-art/actor.webp';
  base.alt='Персонаж';
  hero.append(base);
  const layers=new Map();
  for(const [,slot] of wanted){
   const layer=e('span','play-avatar-layer');
   layer.dataset.slot=slot;
   layers.set(slot,layer);
   hero.append(layer);
  }
  wardrobe.append(hero);
  const model=e('div','play-outfit');
  const chosen=new Map();
  let selected;
  const targets=wanted.map(([,slot])=>{
   const bin=button('play-bin',slot,()=>{if(selected)put(selected,slot);});
   model.append(bin);
   return {bin,slot};
  });
  wardrobe.append(model);
  box.append(wardrobe);
  tileRack([...wanted,...extras],box,(value,tile)=>{
   selected=value;
   for(const candidate of tile.parentElement.children)candidate.classList.toggle('play-selected',candidate===tile);
   put(value,value[1]);
  },[...targets,{bin:hero}],(value,_tile,target)=>put(value,target.slot||value[1]));
  controls(box,button('activity-control','Показать наряд',()=>{
   if(!wanted.every(([label,slot])=>chosen.get(slot)===label)){
    miss('Посмотри на заказ и замени неподходящие вещи.');
    return;
   }
   box.classList.add('play-costumed');
   win('Наряд готов: '+wanted.map(([label])=>label).join(', ')+'.');
  }));
  function put([label,kind],slot) {
   if(kind!==slot){status.textContent='Выбери место для этой вещи.';return;}
   chosen.set(slot,label);
   const destination=targets.find(target=>target.slot===slot).bin;
   destination.replaceChildren(e('span','play-slot-label',slot));
   addPicture(destination,label);
   destination.append(e('span','',label));
   const layer=layers.get(slot);
   layer.replaceChildren();
   addPicture(layer,label);
   if(!layer.children.length)layer.append(e('span','',label));
   if(!reduced())layer.animate?.([{scale:'.84',opacity:.2},{scale:'1.1',opacity:1},{scale:'1'}],{duration:280,easing:'ease-out'});
   status.textContent='Надето: '+label;
  }
 }

 function fill(context,expression,answer,wrong) {
  const {area,status,miss,win}=context;
  const box=panel(area);
  const parts=expression.split('_');
  const slot=button('play-bin play-letter-slot','＿',()=>{if(selected)insert(selected);});
  const word=e('div','play-assembled');
  word.append(e('span','',parts[0]),slot,e('span','',parts[1]||''));
  box.append(word);
  let selected;
  tileRack([answer,...wrong],box,(value,tile)=>{
   selected=value;
   for(const candidate of tile.parentElement.children)candidate.classList.toggle('play-selected',candidate===tile);
   status.textContent='Выбрана буква '+value+'. Нажми на пропуск.';
  },[{bin:slot}],value=>insert(value));
  function insert(value) {
   if(value!==answer){miss('Здесь нужна другая буква.');return;}
   slot.textContent=value;
   win('Восстановлено: '+parts.join(value)+'.');
  }
 }

 function exchange({area,status,miss,win},answer,scrambled) {
  const box=panel(area,'Выбери две буквы или перетащи одну на другую.');
  const letters=[...scrambled];
  const rack=e('div','play-rack');
  let selected=-1;
  const buttons=letters.map((letter,index)=>card(letter,()=>{
   if(selected===-1){selected=index;update();return;}
   swap(selected,index);
  },{image:false}));
  const targets=buttons.map((bin,index)=>({bin,index}));
  buttons.forEach((tile,index)=>connectTileDrag(tile,targets,target=>swap(index,target.index)));
  rack.append(...buttons);
  box.append(rack);
  controls(box,button('activity-control','Проверить',()=>{
   if(letters.join('')!==answer){miss('Буквы пока не на своих местах.');return;}
   win('Ярлык исправлен: '+answer+'.');
  }));
  function swap(from,to) {
   [letters[from],letters[to]]=[letters[to],letters[from]];
   selected=-1;
   update();
   status.textContent='Буквы переставлены.';
  }
  function update(){
   buttons.forEach((item,index)=>{
    item.textContent=letters[index];
    item.setAttribute('aria-label',letters[index]);
    item.classList.toggle('play-selected',selected===index);
   });
  }
 }

 function order({area,stage,status,miss,win},answer,wrong,scene=false) {
  const box=panel(area,'Выложи элементы по порядку. Последний шаг можно отменить.');
  const ordered=e('div','play-order');
  box.append(ordered);
  const placed=[];
  tileRack([...answer,...wrong],box,add,[{bin:ordered}],add);
  controls(box,button('activity-control','Отменить шаг',()=>{
   const last=placed.pop();
   if(last){last.tile.disabled=false;last.token.remove();}
  }),button('activity-control',scene?'Разыграть сцену':cfg.family==='montage'?'Показать историю':'Проверить',()=>{
   if(!answer.every((term,index)=>placed[index]?.value===term)){
    miss('Проверь, в каком порядке стоят элементы.');
    return;
   }
   stage.classList.add('play-action');
   if(scene||cfg.family==='montage'){
    const line=answer.join(scene?' ':' → ');
    const action=scene?performance(line):e('p','play-performance',line);
    box.append(action);
    if(cfg.settings?.hints!==false)say(scene?line:answer.join('. '));
   }else if(cfg.family==='build'){
    const trial=e('div','play-build-trial');
    const transport=picture(cfg.cover,'play-picture')||e('span','',cfg.icon);
    trial.append(transport);
    box.append(trial);
   }
   win(scene?'Сцена готова.':cfg.family==='montage'?'История собрана.':cfg.family==='build'?'Конструкция выдержала пробный запуск.':'Все элементы на своих местах.');
  }));
  function add(value,tile){
   if(tile.disabled||placed.length>=answer.length)return;
   const token=e('span','play-token',value);
   ordered.append(token);
   tile.disabled=true;
   placed.push({value,tile,token});
   status.textContent=placed.length+' из '+answer.length;
  }
 }

 function performance(line,object=cfg.cover) {
  const stage=e('figure','play-performance');
  const floor=e('div','play-performance-floor');
  const actor=e('img','play-performance-actor');
  actor.alt='';
  actor.src='/game-assets/play-art/actor.webp';
  const excerpt=line.toLowerCase();
  const known=[['стул','стул'],['мяч','мяч'],['книг','книга'],['цвет','цветок'],['зайчик','заяц'],['яблок','яблоко'],['ламп','лампа']];
  const item=known.find(([stem])=>excerpt.includes(stem))?.[1]||object;
  floor.append(actor);
  const prop=e('div','play-prop');
  addPicture(prop,item);
  if(!prop.children.length)prop.append(e('span','',item));
  if(excerpt.includes(' под '))floor.classList.add('play-under');
  if(excerpt.includes(' за '))floor.classList.add('play-behind');
  if(excerpt.includes(' на '))floor.classList.add('play-on');
  if(excerpt.includes('несёт')||excerpt.includes('едет'))floor.classList.add('play-carries');
  if(excerpt.includes('стул')||excerpt.includes('стол')||excerpt.includes('ширм')){
   const reference=excerpt.includes('ширм')?'ширма':excerpt.includes('стол')?'стол':'стул';
   const target=e('div','play-scene-reference');
   addPicture(target,reference);
   if(!target.children.length)target.textContent=reference;
   floor.append(target);
  }
  floor.append(prop);
  stage.append(floor,e('figcaption','',line));
  return stage;
 }

 function remember(context,answer,wrong) {
  const {area,status}=context;
  const box=panel(area);
  const example=e('p','play-memory-example',answer);
  addPicture(example,answer);
  const start=button('activity-control','Закрыть образец',()=>{
   box.remove();
   status.textContent='Теперь восстанови слово.';
   order(context,[...answer],wrong);
  });
  box.append(example,start);
 }

 function pairs({area,status,miss,win},links) {
  const open=cfg.family==='match';
  const board=e('div','play-pairs'+(open?' play-open-pairs':''));
  area.append(board);
  const deck=shuffle(links.flatMap((pair,index)=>pair.map((text,side)=>({text,index,side}))));
  let active, matched=0,busy=false;
  for(const [index,item] of deck.entries()){
   item.tile=card(item.text,()=>flip(item));
   item.backup=[...item.tile.childNodes];
   if(!open)hide(item,index);
   board.append(item.tile);
  }
  function hide(item,index){
   item.tile.textContent='✦';
   item.tile.setAttribute('aria-label','Закрытая карточка '+(index+1));
   item.tile.classList.remove('play-selected');
  }
  function flip(item){
   if(busy||active===item||item.tile.disabled)return;
   item.tile.replaceChildren(...item.backup);
   item.tile.setAttribute('aria-label',item.text);
   item.tile.classList.add('play-selected');
   if(cfg.id==='animal-voices'&&item.side===0)say(item.text);
   if(!active){active=item;return;}
   const first=active;
   active=null;
   if(first.index===item.index){
    first.tile.disabled=item.tile.disabled=true;
    first.tile.classList.add('play-matched');
    item.tile.classList.add('play-matched');
    matched++;
    status.textContent='Пары: '+matched+' из '+links.length;
    if(matched===links.length)win('Все пары собраны.');
    return;
   }
   miss('Эти карточки не образуют пару.');
   busy=true;
   timer=setTimeout(()=>{
    for(const card of [first,item]){
     if(!open)hide(card,deck.indexOf(card));
     else card.tile.classList.remove('play-selected');
    }
    busy=false;
   },650);
  }
 }

 function path({area,status,miss,win},answer,phases=false) {
  const box=panel(area,phases?'Иди по соседним клеткам. Если проход закрыт, подожди один ход.':'Проведи пальцем через соседние клетки или нажимай на них по порядку.');
  const board=e('div','play-path');
  const route=shuffle([true,false])[0]?[0,1,2,3,7,6,5,4,8,9,10,11,15,14,13,12]:[15,14,13,12,8,9,10,11,7,6,5,4,0,1,2,3];
  const labels=Array.from({length:16},()=>answer.length===1?'·':['·','◆','✦'][Math.floor(Math.random()*3)]);
  const start=Math.floor(Math.random()*(17-answer.length));
  const correctCells=route.slice(start,start+answer.length);
  for(const [index,term] of answer.entries())labels[correctCells[index]]=term;
  const visited=[];
  let beat=0,drawing=false;
  const trail=trailCanvas('play-trace-line');
  const cells=labels.map((label,index)=>{
   const tile=card(label,()=>step(index),{image:false});
   tile.dataset.step=String(index);
   return tile;
  });
  board.append(trail,...cells);
  board.addEventListener('keydown',event=>moveGridFocus(board,event));
  if(!phases){
   board.addEventListener('pointerdown',event=>{
    if(event.button!==0||locked)return;
    const tile=event.target.closest('[data-step]');
    if(!tile)return;
    drawing=true;
    board.setPointerCapture(event.pointerId);
    step(Number(tile.dataset.step));
   });
   board.addEventListener('pointermove',event=>{
    if(!drawing||locked)return;
    const tile=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-step]');
    if(tile&&board.contains(tile))step(Number(tile.dataset.step),true);
   });
   for(const name of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(name,()=>{drawing=false;});
  }
  box.append(board);
  const play=button('activity-control','Запустить путь',()=>{
   if(visited.length!==answer.length)return;
   board.classList.add('play-path-run');
   play.disabled=undo.disabled=true;
   const traveler=e('span','play-traveler');
   traveler.append(picture(cfg.cover,'play-picture')||e('span','',cfg.icon||'◆'));
   board.append(traveler);
   const move=step=>{
    const index=visited[step];
    traveler.style.setProperty('--traveler-x',((index%4+.5)*25)+'%');
    traveler.style.setProperty('--traveler-y',((Math.floor(index/4)+.5)*25)+'%');
    if(step===visited.length-1){win('Маршрут пройден: '+answer.join(' → ')+'.');return;}
    timer=setTimeout(()=>move(step+1),150);
   };
   move(reduced()?visited.length-1:0);
  });
  const undo=button('activity-control','Отменить шаг',()=>{visited.pop();paint();});
  const wait=button('activity-control','Подождать один ход',()=>{beat++;paint();});
  controls(box,undo,phases?wait:play);
  paint();
  function step(index,quiet=false){
   if(locked||visited.length===answer.length||visited.includes(index))return;
   const last=visited.at(-1);
   const adjacent=last===undefined||Math.abs(last%4-index%4)+Math.abs(Math.floor(last/4)-Math.floor(index/4))===1;
   if(index!==correctCells[visited.length]||!adjacent){
    if(!quiet)miss('Перейди к следующей клетке по порядку.');
    return;
   }
   if(phases&&blocked(index)){
    if(!quiet)miss('Переход закрыт. Подожди один ход.');
    return;
   }
   visited.push(index);
   if(phases)beat++;
   paint();
   if(phases&&visited.length===answer.length)win('Путь пройден: '+answer.join(' → ')+'.');
  }
  function blocked(index){return phases&&visited.length>0&&(index+beat)%3===0;}
  function paint() {
   undo.disabled=visited.length===0;
   play.disabled=visited.length!==answer.length;
   paintTrail(trail,visited,4,'#1a7585');
   for(const [index,tile] of cells.entries()){
    tile.classList.toggle('play-selected',visited.includes(index));
    tile.classList.toggle('play-blocked',!visited.includes(index)&&blocked(index));
    tile.setAttribute('aria-label',labels[index]+(blocked(index)?', переход закрыт':''));
   }
   status.textContent=visited.length+' из '+answer.length;
  }
 }

 function queue({area,status,miss,win},commands,wrong) {
  const box=panel(area,'Составь очередь, затем запусти её.');
  const vista=e('div','play-command-world');
  const path=commands.map((_,index)=>e('span','play-command-stop',String(index+1)));
  const vehicle=picture(cfg.cover,'play-command-vehicle')||e('span','play-command-vehicle','◆');
  const course=e('div','play-command-course');
  course.style.setProperty('--command-stops',String(path.length));
  course.append(...path,vehicle);
  vista.append(course);
  box.append(vista);
  const line=e('div','play-order');
  const chosen=[];
  box.append(line);
  let running=false;
  tileRack([...commands,...wrong],box,(value,tile)=>{
   if(running||chosen.length>=commands.length)return;
   tile.disabled=true;
   const token=e('span','play-token',value);
   line.append(token);
   chosen.push({value,tile,token});
  });
  const undo=button('activity-control','Отменить команду',()=>{
   if(running)return;
   const last=chosen.pop();
   if(last){last.token.remove();last.tile.disabled=false;}
   for(const stop of path)stop.classList.remove('play-selected');
   course.style.setProperty('--command-progress','0');
  });
  const go=button('activity-control','Выполнить команды',()=>{
   if(running||chosen.length!==commands.length){
    status.textContent='Заполни всю очередь.';
    return;
   }
   running=true;
   course.style.setProperty('--command-progress','0');
   for(const stop of path)stop.classList.remove('play-selected');
   const advance=index=>{
    if(index===commands.length){win('Программа выполнена.');return;}
    if(chosen[index].value!==commands[index]){
     miss('Команда '+(index+1)+' требует исправления.');
     while(chosen.length>index){
      const step=chosen.pop();
      step.tile.disabled=false;
      step.token.remove();
     }
     running=false;
     return;
    }
    path[index].classList.add('play-selected');
    course.style.setProperty('--command-progress',String(index+1));
    status.textContent='Выполнено: '+chosen[index].value;
    if(reduced())advance(index+1);
    else timer=setTimeout(()=>advance(index+1),290);
   };
   advance(0);
  });
  controls(box,undo,go);
 }

 function hidden({area,stage,status,miss,win},answer,wrong) {
  const map=panel(area,cfg.family==='fog'?'Запомни карту, затем отправляйся на поиск.':'Открывай участки поля, чтобы найти цель.');
  const rack=e('div','play-hidden-map');
  map.append(rack);
  const fog=cfg.family==='fog';
  let searching=!fog;
  const cells=shuffle([answer,...wrong]).map((label,index)=>{
   const tile=card(label,()=>{
    if(!searching)return;
    tile.classList.remove('play-covered');
    tile.setAttribute('aria-label',label);
    if(label===answer){stage.classList.add('play-action');win('Найдено: '+answer+'.');}
    else miss('Здесь другой предмет. Продолжай поиск.');
   });
   tile.dataset.cover=String(index+1);
   if(searching){tile.classList.add('play-covered');tile.setAttribute('aria-label','Осмотреть участок '+(index+1));}
   rack.append(tile);
   return tile;
  });
  if(fog)controls(map,button('activity-control','Начать поиск',event=>{
   searching=true;
   for(const [index,tile] of cells.entries()){
    tile.classList.add('play-covered');
    tile.setAttribute('aria-label','Осмотреть участок '+(index+1));
   }
   status.textContent='Найди цель на карте.';
   event.currentTarget.disabled=true;
  }));
 }

 function dials({area,miss,win},answer) {
  const box=panel(area,'Переключай колонки по нажатию.');
  const rack=e('div','play-dial-rack');
  const states=[...answer].map(letter=>({options:shuffle([...new Set([letter,'а','о','е','м','р'])]),at:0}));
  states.forEach((state,index)=>{
   if(state.options[0]===answer[index])state.at=1;
   const tile=button('play-card play-dial',state.options[state.at],()=>{
    state.at=(state.at+1)%state.options.length;
    tile.textContent=state.options[state.at];
    tile.setAttribute('aria-label','Диск '+(index+1)+': '+tile.textContent);
   });
   tile.setAttribute('aria-label','Диск '+(index+1)+': '+tile.textContent);
   rack.append(tile);
  });
  box.append(rack);
  controls(box,button('activity-control','Проверить слово',()=>{
   if(states.map(state=>state.options[state.at]).join('')!==answer){
    miss('Сверь буквы и попробуй ещё.');
    return;
   }
   win('Прочитай: '+answer+'.');
  }));
 }

 function count({area,status,miss,win},word,expected,rhythm=false) {
  const box=panel(area,rhythm?'Отбей по одному разу на каждый слог.':'Добавляй предметы по одному.');
  if(rhythm)sayOrShow(word,box);
  const tray=e('div','play-meter');
  box.append(tray);
  const performer=rhythm&&picture(cfg.cover,'play-picture play-rhythm-actor');
  if(performer)box.prepend(performer);
  let marks=0;
  const add=button('activity-control',rhythm?'Отбить слог':'Добавить',()=>{
   if(marks>=12)return;
   marks++;
   const token=e('span','play-count-token');
   addPicture(token,word);
   if(!token.children.length)token.textContent=String(marks);
   tray.append(token);
   if(performer&&!reduced())performer.animate?.([{transform:'translateY(0)'},{transform:'translateY(-.65rem)'},{transform:'translateY(0)'}],{duration:240});
   status.textContent='Сейчас: '+marks;
  });
  controls(box,button('activity-control','Убрать',()=>{
   if(marks>0){marks--;tray.lastElementChild.remove();}
   status.textContent='Сейчас: '+marks;
  }),add,button('activity-control','Проверить',()=>{
   if(marks!==expected){miss('Проверь количество.');return;}
   win(rhythm?'Верный ритм: '+expected+'.':'Нужное количество: '+expected+'.');
  }));
 }

 function evidence({area,status,miss,win},answer,correct,wrong) {
  const box=panel(area,'Отметь '+correct.length+' улики и подкрепи ответ.');
  const marked=new Set();
  tileRack([...correct,...wrong],box,(term,tile)=>{
   if(marked.has(term))marked.delete(term);
   else marked.add(term);
   tile.setAttribute('aria-pressed',String(marked.has(term)));
   status.textContent='Отмечено: '+marked.size;
  });
  controls(box,button('activity-control','Проверить улики',()=>{
   if(marked.size!==correct.length||correct.some(term=>!marked.has(term))){
    miss('Перечитай вопрос и проверь, какие улики подходят.');
    return;
   }
   win('Дело раскрыто: '+answer+'.');
  }));
 }

 function familyMarker(parent) {
  if(!cfg.family)return;
  const marker=e('div','play-family');
  marker.append(visual(cfg.family,'play-family-art'),e('span','',cfg.familyName));
  parent.append(marker);
 }
 function legacyEntry(question) {
  if(!question.options||question.correct===undefined)return null;
  const label=item=>typeof item==='string'?item:item.text;
  const answer=label(question.options[question.correct]);
  const wrong=question.options.filter((_,index)=>index!==question.correct).map(label);
  if(cfg.id==='syllable-count')return ['rhythm',question.prompt,question.speech,answer];
  if(cfg.id==='missing-vowel'&&question.cue.includes('_'))return ['fill',question.prompt,question.cue,answer,wrong];
  if(cfg.id==='syllable-garden'&&question.cue.startsWith('__'))return ['fill',question.prompt,question.cue.replace(/^__/, '_'),answer,wrong];
  if(cfg.id==='last-letter'&&question.speech){
   const start=answer.toLowerCase();
   const next=exerciseWords.find(item=>item.word.startsWith(start)&&item.word!==question.speech&&speechGameArt.source(item.word));
   const distractor=exerciseWords.find(item=>!item.word.startsWith(start)&&item.word!==question.speech&&speechGameArt.source(item.word));
   if(next&&distractor)return ['build',question.prompt,[question.speech,next.word],[distractor.word]];
  }
  if(cfg.id==='word-length'){
   const distinct=new Map([answer,...wrong].map(word=>[word.length,word]));
   return ['build',question.prompt,[...distinct].sort(([a],[b])=>a-b).map(([,word])=>word),[]];
  }
  if(cfg.family==='match')return ['text-choice',question.prompt,answer,wrong];
  if(['switch','aim','locks'].includes(cfg.family)||['sound-pairs','odd-letter','sound-ladder'].includes(cfg.id)){
   return ['one',question.prompt,answer,wrong];
  }
  return null;
 }
 function resultGallery(exercise) {
  const terms=[];
  if(exercise?.pairs)terms.push(...exercise.pairs.map(pair=>pair.word));
  for(const item of exercise?.rounds||[]){
   if(item.play){
    const [type,,first,second]=item.play;
    if(['audio','one','listen','swap','recall','hidden','dials','evidence'].includes(type))terms.push(first);
    if(type==='fill')terms.push(first.replace('_',second));
    if(type==='scene')terms.push(split(first).join(' '));
    if(type==='draw')terms.push(split(first).join(' '));
    continue;
   }
   const option=item.options?.[item.correct];
   terms.push(item.cueArt||item.speech||item.words?.join(' ')||item.word?.split(':').at(-1)||(typeof option==='string'?option:option?.text));
  }
  const words=[...new Set(terms.filter(term=>typeof term==='string'&&/[а-яё]/iu.test(term)&&term.length<=70))].slice(0,6);
  if(!words.length)return null;
  const gallery=e('div','play-result-gallery');
  gallery.setAttribute('aria-label','Пересмотреть материал');
  for(const word of words)gallery.append(card(word,()=>say(word)));
  return gallery;
 }
 return {rounds,render,familyMarker,performance,resultGallery,legacyEntry,visual};
})();
