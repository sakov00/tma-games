// The exercise generator provides the speech task. The board controls how it is played.
const roadGames=new Set([
 'sound-train','sound-delivery','word-position','animal-home','bridge','logic-chain',
 'word-relation','preposition-room','opposite-gates','letter-workshop'
]);
const timingGames=new Set([
 'sound-hunt','fishing','sound-balloons','sound-compare','sound-lab','count-pictures',
 'syllable-count','letter-count','vowel-count','consonant-count'
]);
function activityType(game) {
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
 const actions={drive:driveActivity,catch:catchActivity,sort:sortActivity};
 const area=e('section','activity activity-'+activityType(cfg));
 const status=e('p','activity-status');
 status.setAttribute('role','status');
 const options=question.options.map((value,index)=>({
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
  status.textContent=question.success||text;
  complete();
 }
 root.append(area);
 activityCleanup=actions[activityType(cfg)](area,question,options,status,miss,win)||null;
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
  const bin=button('cargo-bin',label,()=>{if (active) place(active,correct);});
  bins.append(bin);
  return {bin,correct};
 });
 function place(card,correct) {
  if (locked||card.button.disabled) return;
  if (card.option.correct!==correct) {
   miss('Эта карточка не для этого ящика. Попробуй ещё.');
   return;
  }
  card.button.disabled=true;
  card.button.setAttribute('aria-pressed','false');
  card.button.classList.add('delivered');
  active=null;
  track.textContent='Разложено '+(++count)+' из '+options.length;
  status.textContent='Карточка на месте!';
  if (count===options.length) {
   for (const {bin} of destinations) bin.disabled=true;
   win('Готово! Проговори: '+options.find(option=>option.correct).text);
  } else {
   cards.find(item=>!item.button.disabled)?.button.focus();
  }
 }
 for (const option of shuffle(options)) {
  const card={option,button:button('cargo-card','',()=>select(card))};
  cards.push(card);
  card.button.setAttribute('aria-pressed','false');
  card.button.append(activityLabel(option,question));
  connectCargoDrag(card,destinations,place);
  deck.append(card.button);
 }
}

function connectCargoDrag(card,destinations,place) {
 const item=card.button;
 let pointer;
 let dragged=false;
 item.addEventListener('pointerdown',event=>{
  if (item.disabled||event.button!==0||pointer) return;
  dragged=false;
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
  item.setPointerCapture(event.pointerId);
 });
 item.addEventListener('pointermove',event=>{
  if (pointer?.id!==event.pointerId) return;
  const x=event.clientX-pointer.x;
  const y=event.clientY-pointer.y;
  if (Math.hypot(x,y)>9) dragged=true;
  if (!dragged) return;
  item.classList.add('cargo-dragging');
  item.style.transform='translate('+x+'px,'+y+'px)';
 });
 function release(event,drop) {
  if (pointer?.id!==event.pointerId) return;
  pointer=null;
  item.classList.remove('cargo-dragging');
  item.style.transform='';
  if (!dragged||!drop) return;
  const target=destinations.find(({bin})=>{
   const rect=bin.getBoundingClientRect();
   return event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
  });
  if (target) place(card,target.correct);
 }
 item.addEventListener('pointerup',event=>release(event,true));
 item.addEventListener('pointercancel',event=>release(event,false));
 item.addEventListener('lostpointercapture',event=>release(event,false));
 item.addEventListener('click',event=>{
  if (dragged&&event.detail>0) event.stopImmediatePropagation();
  dragged=false;
 },true);
}

function catchActivity(area,question,options,status,miss,win) {
 const lane=e('div','catch-lane');
 const target=e('div','catch-window');
 const moving=e('div','catch-object');
 const signal=e('p','activity-counter','Конвейер остановлен');
 const sequence=shuffle(options);
 let index=0, elapsed=0, previous=null, frame, running=false, inside=false;
 const duration=cfg.settings?.difficulty==='hard'?3200:cfg.settings?.difficulty==='easy'?5600:4400;
 const pause=button('activity-control','Запустить конвейер',toggle);
 const grab=button('activity-control','Поймать',()=>{
  if (locked||!running) return;
  const option=sequence[index];
  if (inside&&option.correct) {
   running=false;
   cancelAnimationFrame(frame);
   pause.disabled=grab.disabled=true;
   win('Поймано! Проговори: '+option.text);
  } else {
   miss(inside?'Поймано другое слово. Попробуй ещё.':'Дождись, пока карточка попадёт в зону ловли, и попробуй ещё.');
  }
 });
 grab.disabled=true;
 lane.append(target,moving);
 const controls=e('div','catch-controls');
 controls.append(pause,grab);
 area.append(e('p','activity-instructions','Запусти конвейер и поймай нужную карточку в зелёной зоне.'),lane,signal,controls);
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
  grab.disabled=!running;
  pause.textContent=running?'Пауза':'Продолжить';
  if (running) {
   frame=requestAnimationFrame(tick);
   grab.focus();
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
 const cells=[];
 const directions={ArrowLeft:[-1,0,'←','Влево'],ArrowUp:[0,-1,'↑','К гаражу'],ArrowDown:[0,1,'↓','К остановкам'],ArrowRight:[1,0,'→','Вправо']};
 board.style.setProperty('--stations',columns);
 depots.style.setProperty('--stations',columns);
 board.setAttribute('aria-hidden','true');
 for (let i=0;i<columns*3;i++) {
  const cell=e('div','drive-cell',i===start?'🏠':obstacles.has(i)?'🚧':'');
  cells.push(cell);
  board.append(cell);
 }
 const car=e('span','drive-car',cfg.id==='sound-train'?'🚂':'🚚');
 for (const station of stations) depots.append(activityLabel(station,question));
 const load=button('activity-control','Забрать груз',()=>{
  if (locked||y!==2||cargo) return;
  if (!stations[x].correct) {
   miss('Здесь другой груз. Попробуй ещё.');
   return;
  }
  cargo=stations[x];
  paint();
  status.textContent='Груз на борту! Возвращайся в гараж.';
  controls.firstElementChild.focus();
 });
 function paint() {
  const cell=cells[y*columns+x];
  cell.append(car);
  board.classList.toggle('drive-loaded',!!cargo);
  load.disabled=y!==2||!!cargo;
 }
 function move(dx,dy) {
  if (locked) return;
  const nextX=x+dx,nextY=y+dy;
  if (nextX<0||nextX>=columns||nextY<0||nextY>2||obstacles.has(nextY*columns+nextX)) return;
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
 area.append(instruction,board,depots,controls,load);
 paint();
}
