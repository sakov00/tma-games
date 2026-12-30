// The exercise generator provides the speech task. The board controls how it is played.
const roadGames=new Set([
 'sound-train','word-position','animal-home','bridge',
 'word-relation','preposition-room','opposite-gates','letter-workshop'
]);
const timingGames=new Set([
 'sound-hunt','fishing','sound-balloons','sound-compare','sound-lab'
]);
const countingGames=new Set(['count-pictures','syllable-count','letter-count','vowel-count','consonant-count']);
function activityType(game) {
 if (game.id==='sound-delivery') return 'race';
 if (countingGames.has(game.id)) return 'count';
 if (roadGames.has(game.id)) return 'drive';
 if (timingGames.has(game.id)||game.interaction==='catch') return 'catch';
 return 'sort';
}

function activityLabel(option, question) {
 const item=e('span','activity-label');
 if (cfg.settings?.mode!=='text'&&!question.hideOptionArt) {
  const image=picture(option.text,'activity-art');
  if (image) item.append(image);
 }
 item.append(e('span','',option.text));
 return item;
}

function playActivity(question, complete) {
 const type=question.chain?'chain':activityType(cfg);
 const actions={drive:driveActivity,catch:catchActivity,sort:sortActivity,chain:chainActivity,race:raceActivity,count:countActivity};
 const area=e('section','activity activity-'+type);
 const status=e('p','activity-status');
 status.setAttribute('role','status');
 const options=question.options?.map((value,index)=>({
  text:typeof value==='string'?value:value.text,
  correct:index===question.correct,
  speakable:typeof value==='object'
 }));
 function miss(text) {
  mistakes++;
  window.LogoFeedback?.answer(false);
  status.textContent=text;
 }
 function win(text) {
  if (locked) return;
  locked=true;
  window.LogoFeedback?.answer(true);
  area.classList.add('activity-complete');
  status.textContent=question.success||text;
  if(typeof playableStage==='undefined'||!playableStage||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)complete();
  else timer=setTimeout(complete,460);
 }
 playfield.append(area);
 activityCleanup=actions[type](area,question,options,status,miss,win)||null;
 area.append(status);
}

function sortActivity(area,question,options,status,miss,win) {
 const deck=e('div','cargo-deck');
 const bins=e('div','cargo-bins');
 const track=e('p','activity-counter','Разложено 0 из '+options.length);
 const cards=[];
 let active=null;
 let count=0;
 area.append(e('p','activity-instructions','Разложи все карточки. Перетащи карточку в ящик или сначала выбери её, затем нажми на ящик.'),track,deck,bins);
 function select(card) {
  active?.button.setAttribute('aria-pressed','false');
  active=card;
  card.button.setAttribute('aria-pressed','true');
  if (card.option.speakable&&cfg.settings?.hints!==false) say(card.option.text);
 }
 const destinations=[['Подходит',true],['Остальные',false]].map(([label,correct])=>{
  const count=e('span','cargo-bin-total','0');
  const bin=button('cargo-bin','',()=>{if (active) place(active,destination);});
  const destination={bin,correct,count,total:0};
  count.setAttribute('aria-hidden','true');
  bin.setAttribute('aria-label',label);
  bin.append(e('span','',label),count);
  bins.append(bin);
  return destination;
 });
 function place(card,destination) {
  if (locked||card.button.disabled) return;
  if (card.option.correct!==destination.correct) {
   miss('Эта карточка не для этого ящика. Попробуй ещё.');
   return;
  }
  card.button.disabled=true;
  card.button.setAttribute('aria-pressed','false');
  card.button.classList.add('delivered');
  active?.button.setAttribute('aria-pressed','false');
  active=null;
  destination.count.textContent=String(++destination.total);
  cuePlacement(destination.bin);
  track.textContent='Разложено '+(++count)+' из '+options.length;
  status.textContent='Карточка на месте!';
  if (count===options.length) {
   for (const {bin} of destinations) bin.disabled=true;
   win('Готово! Проговори: '+options.find(option=>option.correct).text);
  } else {
   cards.find(item=>!item.button.disabled)?.button.focus({preventScroll:true});
  }
 }
 for (const option of shuffle(options)) {
  const card={option,button:button('cargo-card','',()=>select(card))};
  cards.push(card);
  card.button.setAttribute('aria-pressed','false');
  card.button.append(activityLabel(option,question));
  connectTileDrag(card.button,destinations,target=>place(card,target));
  deck.append(card.button);
 }
}

function cuePlacement(target) {
 target.animate?.([{transform:'scale(1)'},{transform:'scale(1.045)'},{transform:'scale(1)'}],{
  duration:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:170
 });
}

function countActivity(area,question,options,status,miss,win) {
 const answer=Number(options.find(option=>option.correct).text);
 const limit=Math.max(8,answer+2);
 const pile=e('div','count-pile');
 const counter=e('p','activity-counter','Кубиков: 0');
 let count=0;
 const buttons=e('div','count-controls');
 const remove=button('activity-control','−',()=>change(-1));
 remove.setAttribute('aria-label','Убрать кубик');
 const add=button('activity-control','+',()=>change(1));
 add.setAttribute('aria-label','Добавить кубик');
 const check=button('activity-control','Проверить башню',()=>{
  if(count!==answer){
   miss('Количество не совпало. Добавь или убери кубики и попробуй ещё.');
   return;
  }
  remove.disabled=add.disabled=check.disabled=true;
  win('Башня готова: '+answer+'. Посчитай вслух.');
 });
 remove.disabled=true;
 function change(delta){
  if(locked||count+delta<0||count+delta>limit)return;
  if(delta>0){
   const cube=e('span','count-cube',String(count+1));
   cube.setAttribute('aria-hidden','true');
   pile.append(cube);
   cuePlacement(cube);
  }else{
   pile.lastChild.remove();
  }
  count+=delta;
  counter.textContent='Кубиков: '+count;
  remove.disabled=count===0;
  add.disabled=count===limit;
  status.textContent='';
 }
 buttons.append(remove,add,check);
 area.append(e('p','activity-instructions','Собери башню из нужного количества кубиков, затем проверь её.'),pile,counter,buttons);
}

function chainActivity(area,question,_options,status,miss,win) {
 const {sequence,gaps,tiles}=question.chain;
 const board=e('div','chain-board');
 const rack=e('div','chain-rack');
 const track=e('p','activity-counter','Детали 0 из '+gaps.length);
 const cards=[];
 const destinations=[];
 let active=null;
 let count=0;
 area.append(e('p','activity-instructions','Поставь детали в пустые места. Перетащи деталь или нажми на неё, затем на пустое место.'),board,rack,track);
 for (const [index,text] of sequence.entries()) {
  if (!gaps.includes(index)) {
   const tile=e('div','chain-fixed');
   tile.append(activityLabel({text},question));
   board.append(tile);
   continue;
  }
  const bin=button('chain-slot','+',()=>{if (active) place(active,destination);});
  bin.setAttribute('aria-label','Пустое место '+(index+1));
  const destination={bin,index,text};
  destinations.push(destination);
  board.append(bin);
 }
 function place(card,destination) {
  const slot=destination.bin;
  if (locked||card.button.disabled||slot.disabled) return;
  if (card.text!==destination.text) {
   miss('Эта деталь сюда не подходит. Попробуй ещё.');
   return;
  }
  slot.disabled=true;
  slot.classList.add('chain-filled');
  slot.setAttribute('aria-label','Место '+(destination.index+1)+': '+card.text);
  slot.replaceChildren(activityLabel({text:card.text},question));
  card.button.disabled=true;
  card.button.classList.add('delivered');
  card.button.setAttribute('aria-pressed','false');
  active?.button.setAttribute('aria-pressed','false');
  active=null;
  track.textContent='Детали '+(++count)+' из '+gaps.length;
  cuePlacement(slot);
  if (count===gaps.length) win(question.routeWord?'Узор собран! Назови картинки по порядку.':'Мост готов! Прочитай числа по порядку.');
  else {
   status.textContent='Деталь на месте.';
   cards.find(item=>!item.button.disabled)?.button.focus({preventScroll:true});
  }
 }
 for (const text of shuffle(tiles)) {
  const tile=button('cargo-card chain-piece','',()=>{
   active?.button.setAttribute('aria-pressed','false');
   active=card;
   tile.setAttribute('aria-pressed','true');
  });
  const card={text,button:tile};
  cards.push(card);
  tile.setAttribute('aria-pressed','false');
  tile.append(activityLabel({text},question));
  connectTileDrag(card.button,destinations,target=>place(card,target));
  rack.append(tile);
 }
}

function catchActivity(area,question,options,status,miss,win) {
 const lane=e('div','catch-lane');
 const target=e('div','catch-window');
 const moving=button('catch-object','',catchCard);
 moving.tabIndex=-1;
 const signal=e('p','activity-counter','Конвейер остановлен');
 const sequence=shuffle(options);
 let index=0, elapsed=0, previous=null, frame, running=false, inside=false;
 const duration=cfg.settings?.difficulty==='hard'?3200:cfg.settings?.difficulty==='easy'?5600:4400;
 const pause=button('activity-control','Запустить конвейер',toggle);
 const grab=button('activity-control','Поймать',catchCard);
 function catchCard() {
  if (locked||!running) return;
  const option=sequence[index];
  if (inside&&option.correct) {
   running=false;
   cancelAnimationFrame(frame);
   pause.disabled=grab.disabled=moving.disabled=true;
   moving.classList.add('caught-object');
   win('Поймано! Проговори: '+option.text);
  } else {
   miss(inside?'Поймано другое слово. Попробуй ещё.':'Дождись, пока карточка попадёт в зону ловли, и попробуй ещё.');
  }
 }
 grab.disabled=moving.disabled=true;
 lane.append(target,moving);
 const controls=e('div','catch-controls');
 controls.append(pause,grab);
 area.append(e('p','activity-instructions','Запусти конвейер. В зелёной зоне нажми на нужную карточку или на кнопку «Поймать».'),lane,signal,controls);
 function showCard() {moving.replaceChildren(activityLabel(sequence[index],question));}
 function tick(time) {
  if (!running||locked) return;
  if (previous!==null) elapsed+=Math.min(50,time-previous);
  previous=time;
  if (elapsed>=duration) {
   elapsed%=duration;
   index=(index+1)%sequence.length;
   showCard();
  }
  const phase=elapsed/duration;
  moving.style.setProperty('--catch-progress',String(phase));
  inside=phase>=.34&&phase<=.66;
  const phaseLabel=inside?'В зоне ловли':phase<.34?'Приближается':'Зона позади';
  if (signal.textContent!==phaseLabel) signal.textContent=phaseLabel;
  lane.classList.toggle('catch-ready',inside);
  frame=requestAnimationFrame(tick);
 }
 function toggle() {
  running=!running;
  previous=null;
  grab.disabled=moving.disabled=!running;
  pause.textContent=running?'Пауза':'Продолжить';
  if (running) {
   frame=requestAnimationFrame(tick);
   grab.focus({preventScroll:true});
  } else {
   cancelAnimationFrame(frame);
   signal.textContent='Пауза';
  }
 }
 showCard();
 return ()=>{running=false;if(frame!==undefined)cancelAnimationFrame(frame);};
}

function driveActivity(area,question,options,status,miss,win) {
 const ordered=cfg.id==='sound-train'||cfg.mechanic==='target-position';
 const stations=ordered?options:shuffle(options);
 const columns=stations.length;
 const board=e('div','drive-board');
 const controls=e('div','drive-controls');
 const depots=e('div','drive-stations');
 const instruction=e('p','activity-instructions','Стрелками подъедь к подходящей остановке, нажми «Забрать груз» и вернись в гараж.');
 const start=0;
 const obstacles=new Set(cfg.level>=2&&columns>1?[columns+1]:[]);
 let x=start,y=0,cargo=null;
 const directions={ArrowLeft:[-1,0,'←','Влево'],ArrowUp:[0,-1,'↑','К гаражу'],ArrowDown:[0,1,'↓','К остановкам'],ArrowRight:[1,0,'→','Вправо']};
 board.style.setProperty('--stations',columns);
 depots.style.setProperty('--stations',columns);
 board.setAttribute('aria-hidden','true');
 for (let i=0;i<columns*3;i++) {
  const cell=e('div','drive-cell',i===start?'🏠':obstacles.has(i)?'🚧':'');
  if(i===start)cell.classList.add('drive-garage');
  if(obstacles.has(i))cell.classList.add('drive-obstacle');
  if(i>=2*columns)cell.classList.add('drive-platform');
  board.append(cell);
 }
 const car=e('span','drive-car');
 if(typeof playableStage!=='undefined'&&playableStage){
  const sprite=e('img','drive-sprite');
  sprite.src='/game-assets/play-art/props/'+(cfg.id==='sound-train'?'train':'truck')+'.webp';
  sprite.alt='';
  sprite.draggable=false;
  car.append(sprite);
 }else car.textContent=cfg.id==='sound-train'?'🚂':'🚚';
 board.append(car);
 const stationLabels=stations.map(station=>activityLabel(station,question));
 depots.append(...stationLabels);
 const load=button('activity-control','Забрать груз',()=>{
  if (locked||y!==2||cargo) return;
  if (!stations[x].correct) {
   miss('Здесь другой груз. Попробуй ещё.');
   return;
  }
  cargo=stations[x];
  paint();
  status.textContent='Груз на борту! Возвращайся в гараж.';
  controls.firstElementChild.focus({preventScroll:true});
 });
 function paint() {
  car.style.setProperty('--drive-x',x);
  car.style.setProperty('--drive-y',y);
  stationLabels.forEach((station,i)=>station.classList.toggle('drive-current',y===2&&x===i));
  board.classList.toggle('drive-loaded',!!cargo);
  load.disabled=y!==2||!!cargo;
 }
 function move(dx,dy) {
  if (locked) return;
  const nextX=x+dx,nextY=y+dy;
  if (nextX<0||nextX>=columns||nextY<0||nextY>2) return;
  if (obstacles.has(nextY*columns+nextX)) {
   status.textContent='Дорога закрыта. Выбери другой путь.';
   return;
  }
  x=nextX;y=nextY;
  paint();
  if (cargo&&x===start&&y===0) {
   for (const control of controls.children) control.disabled=true;
   win('Доставлено! Проговори: '+(question.speech||cargo.text));
  }
 }
 for (const [dx,dy,label,name] of Object.values(directions)) {
  const control=button('activity-control',label,()=>move(dx,dy));
  control.setAttribute('aria-label',name);
  controls.append(control);
 }
 controls.addEventListener('keydown',event=>{
  const direction=directions[event.key];
  if (!direction) return;
  event.preventDefault();
  move(...direction);
 });
 if(typeof playableStage!=='undefined'&&playableStage){
  instruction.textContent='Подъедь к нужной остановке стрелками или свайпом по полю. Забери груз и вернись в гараж.';
  let gesture;
  board.addEventListener('pointerdown',event=>{
   if(event.button!==0||locked||gesture)return;
   gesture={id:event.pointerId,x:event.clientX,y:event.clientY};
   board.setPointerCapture(event.pointerId);
  });
  board.addEventListener('pointerup',event=>{
   if(gesture?.id!==event.pointerId)return;
   const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
   gesture=null;
   if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;
   if(Math.abs(dx)>Math.abs(dy))move(Math.sign(dx),0);
   else move(0,Math.sign(dy));
  });
  for(const type of ['pointercancel','lostpointercapture'])board.addEventListener(type,()=>{gesture=null;});
 }
 area.append(instruction,board,depots,controls,load);
 paint();
}

function raceActivity(area,question,options,status,miss,win) {
 const cargo=options.find(option=>option.correct);
 const loads=shuffle([cargo,...shuffle(options.filter(option=>!option.correct)).slice(0,2)]);
 while (loads.length<3) loads.push(null);
 const checkpoints=[
  {label:'Объедь дорожный конус',blocked:Math.floor(Math.random()*3)},
  {label:'Подъедь к нужной карточке',loads},
  {label:'Объедь конус перед финишем',blocked:Math.floor(Math.random()*3)}
 ];
 const board=e('div','race-board');
 const motion=e('div','race-motion');
 const row=e('div','race-checkpoint');
 const truck=e('span','race-truck','🚚');
 truck.setAttribute('aria-hidden','true');
 const stage=e('p','activity-counter');
 const approach=e('progress','race-approach');
 approach.max=100;
 approach.setAttribute('aria-label','До следующего участка');
 const controls=e('div','race-controls');
 const names=['Левая полоса','Средняя полоса','Правая полоса'];
 let lane=1,checkpoint=0,elapsed=0,previous=null,frame,running=false;
 const duration=cfg.settings?.difficulty==='easy'?4800:cfg.settings?.difficulty==='hard'?2700:3700;
 const laneButtons=names.map((name,index)=>{
  const control=button('activity-control',name,()=>steer(index));
  controls.append(control);
  return control;
 });
 const toggle=button('activity-control','Начать рейс',()=>{
  running=!running;
  previous=null;
  toggle.textContent=running?'Пауза':'Продолжить рейс';
  if (running) {
   frame=requestAnimationFrame(tick);
   laneButtons[lane].focus({preventScroll:true});
  } else cancelAnimationFrame(frame);
 });
 function steer(index) {
  if (locked||index<0||index>=names.length) return;
  lane=index;
  truck.style.setProperty('--race-lane',lane);
  laneButtons.forEach((control,i)=>control.setAttribute('aria-pressed',String(i===lane)));
 }
 function showCheckpoint() {
  const next=checkpoints[checkpoint];
  stage.textContent=(checkpoint+1)+' из '+checkpoints.length+' · '+next.label;
  row.replaceChildren(...names.map((_,index)=>{
   const card=next.loads?.[index];
   if (card) return activityLabel(card,question);
   const object=e('span','race-marker',next.blocked===index?'🚧':'');
   if (next.blocked===index) object.setAttribute('aria-label','Дорожный конус');
   return object;
  }));
  motion.style.setProperty('--race-phase','0');
  approach.value=0;
 }
 function tick(time) {
  if (!running||locked) return;
  if (previous!==null) elapsed+=Math.min(50,time-previous);
  previous=time;
  const phase=Math.min(1,elapsed/duration);
  motion.style.setProperty('--race-phase',String(phase));
  approach.value=phase*100;
  if (elapsed>=duration) {
   const next=checkpoints[checkpoint];
   const blocked=next.blocked===lane;
   const wrongLoad=next.loads&&!next.loads[lane]?.correct;
   if (blocked||wrongLoad) {
    miss(blocked?'Путь закрыт. Смени полосу и попробуй ещё.':'Этот груз не подходит. Попробуй ещё.');
   } else {
    checkpoint++;
    status.textContent=next.loads?'Груз взят. Теперь к финишу!':'Полоса свободна!';
    if (next.loads) board.classList.add('race-loaded');
    if (checkpoint===checkpoints.length) {
     running=false;
     toggle.disabled=true;
     for (const control of laneButtons) control.disabled=true;
     win('Рейс завершён! Проговори: '+cargo.text);
     return;
    }
   }
   elapsed=0;
   showCheckpoint();
  }
  frame=requestAnimationFrame(tick);
 }
 controls.addEventListener('keydown',event=>{
  if (event.key!=='ArrowLeft'&&event.key!=='ArrowRight') return;
  event.preventDefault();
  steer(lane+(event.key==='ArrowLeft'?-1:1));
 });
 motion.append(row);
 board.append(motion,truck);
 area.append(e('p','activity-instructions','Меняй полосу, чтобы объехать препятствия, подобрать нужный груз и добраться до финиша.'),stage,board,approach,controls,toggle);
 steer(lane);
 showCheckpoint();
 return ()=>{running=false;if(frame!==undefined)cancelAnimationFrame(frame);};
}
