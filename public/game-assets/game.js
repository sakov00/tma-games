const cfg=JSON.parse(document.getElementById('game-data').textContent);
const $=id=>document.getElementById(id);
const guestDemo=typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='1';
if(typeof location!=='undefined') { const requested=new URLSearchParams(location.search).get('sound');if(cfg.sounds?.includes(requested))cfg.target=requested; }
const root=$('play');let round=0,solved=0,locked=false,timer=null,runId=0,sessionId=null,mistakes=0;
let playfield=root;
const artwork=typeof speechGameArt==='undefined'?null:speechGameArt;
const raceTheme=typeof deliveryPlayable==='undefined'?null:deliveryPlayable.theme(cfg.id);
const deliveryEdition=!!raceTheme;
const illustrated=!!artwork&&['sound-hunt','sound-train','phrase-builder'].includes(cfg.id);
const pictureMode=illustrated&&cfg.id!=='phrase-builder';
if(pictureMode)cfg.pictureWords=artwork.words;
const originalTarget=cfg.target;
function applySettings(settings){cfg.settings=settings;cfg.target=settings.sound||originalTarget;if(pictureMode){if(settings.mode==='picture')cfg.pictureWords=artwork.words;else delete cfg.pictureWords;}}
const persistedSettings=window.LogoWorkspace?.settings(cfg);if(persistedSettings)applySettings(persistedSettings);
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
const e=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const button=(cls,text,fn)=>{const b=e('button',cls,text);b.type='button';b.onclick=fn;return b;};
const playableStage=!!cfg.family&&typeof cataloguePlay!=='undefined'&&!deliveryEdition;
if(playableStage&&!Array.isArray(cfg.plays)&&cfg.mode!=='memory')cfg.defaultCount=3;
function trailCanvas(className) {
 const canvas=e('canvas',className);
 canvas.width=canvas.height=512;
 canvas.setAttribute('aria-hidden','true');
 return canvas;
}
function paintTrail(canvas,cells,columns,color) {
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 const step=canvas.width/columns;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(cells.length<2)return;
 ctx.lineWidth=step*.08;
 ctx.strokeStyle=color;
 ctx.lineCap=ctx.lineJoin='round';
 ctx.beginPath();
 for(const [index,cell] of cells.entries()){
  const x=(cell%columns+.5)*step;
  const y=(Math.floor(cell/columns)+.5)*step;
  if(index)ctx.lineTo(x,y);
  else ctx.moveTo(x,y);
 }
 ctx.stroke();
}
function picture(word,cls='object-art',description=''){
 const src=artwork?.source(word);if(!src)return null;
 const img=e('img',cls);img.src=src;img.alt=description;img.width=224;img.height=224;img.decoding='async';img.draggable=false;
 img.onerror=()=>{img.hidden=true;};return img;
}
function scene(q,parent){
 if(!illustrated){
 if(!q.visual&&!q.cue&&!q.cueArt)return false;
 const stage=e('div','expanded-stage');
 const row=words=>{const r=e('div','visual-row');for(const word of words){const card=e('div','visual-card');const img=picture(word,'',word);if(img){img.onerror=()=>card.replaceChildren(e('span','',word));card.append(img);}else card.append(e('span','',word));r.append(card);}return r;};
 if(q.visual){stage.append(row(q.visual));if(q.visualAfter){stage.append(e('div','visual-cue-label','После изменения'),row(q.visualAfter));}}
 else {
  const cueWord=q.cue?.split('\n').at(-1)?.trim();
  const img=cfg.settings?.mode!=='text'&&!q.auditory&&picture(q.cueArt||cueWord,'stage-art',q.cue?'':q.cueArt);
  if(img)stage.append(img);
  if(q.cue){
   const caption=img&&/^\p{Extended_Pictographic}/u.test(q.cue)&&q.cue.includes('\n')?cueWord:q.cue;
   stage.append(e('div','stage-cue',caption));
  }
 }
 if(q.visual&&q.cue)stage.append(e('div','stage-cue',q.cue));
 parent.append(stage);return true;
 }
 const stage=e('div','scene scene-'+cfg.id);
 if(cfg.id==='sound-hunt'){
  stage.append(e('span','target-letter',cfg.target||'Р'));
 }else{
  const art=picture(q.cueArt,'scene-object');if(art)stage.append(art);
  const text=cfg.id==='sound-train'?q.speech:q.cue;
  if(text)stage.append(e('div','scene-word',text));
 }
 parent.append(stage);return true;
}
function say(text){if(window.LogoFeedback?.canSpeak?.()===false)return;window.LogoFeedback?.duck();if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined')return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ru-RU';const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('ru'));if(voice)u.voice=voice;u.rate=.8;speechSynthesis.speak(u);}catch{}}
function listen(text,parent){if(!text||!('speechSynthesis' in window))return;parent.append(button('listen','🔊 Слушать',()=>say(text)));}
function progress(n,total){$('counter').textContent=n+' из '+total;$('bar').style.width=(n/total*100)+'%';}
function finish(total){
 locked=true;
 root.replaceChildren();
 progress(total,total);
 const box=e('div','finish');
 if(deliveryEdition){
  const truck=e('img','play-finish-art');
  truck.src=raceTheme.vehicle;
  truck.alt='';
  box.append(truck);
 }else if(typeof cataloguePlay!=='undefined'&&cfg.family)box.append(cataloguePlay.visual(cfg.family,'play-finish-art'));
 else box.append(e('div','celebrate','🎉'));
 if(playableStage)box.classList.add('playable-finish');
 box.append(e('h2','',deliveryEdition?raceTheme.finish:'Молодец!'),e('p','',deliveryEdition?raceTheme.score+': '+total:'Ты выполнил все '+total+' заданий.'),e('p','',`Ошибочных попыток: ${mistakes}`));
 if(typeof legacyScenePlay!=='undefined'){
  const sceneRecap=legacyScenePlay.recap(sceneResults,cfg);
  if(sceneRecap)box.append(sceneRecap);
 }
 if(typeof cataloguePlay!=='undefined'){
  const gallery=cataloguePlay.resultGallery(currentExercise);
  if(gallery)box.append(gallery);
 }
 box.append(button('restart','Новый набор',()=>start()));
 if(currentExercise)box.append(button('activity-control','Повторить этот набор',()=>start(currentExercise)));
 const back=e('a','back','В каталог игр');
 back.href=guestDemo?'/demo/':'/#catalog';
 back.setAttribute('data-game-return','');
 box.append(back);
 root.append(box);
 if(window.LogoWorkspace&&!guestDemo&&sessionId){
  const status=e('p','caption','Сохраняем результат…');
  status.setAttribute('role','status');
  box.append(status);
  const finishedId=sessionId,finishedMistakes=mistakes,finishedSettings=cfg.settings;
  const save=()=>window.LogoWorkspace.run(cfg,finishedSettings,'finish',finishedId,total,finishedMistakes).then(ok=>{
   status.textContent=ok?'Результат сохранён в кабинете.':'Не удалось сохранить результат.';
   if(!ok)status.append(button('listen','Повторить сохранение',save));
  });
  save();
 }
}
function next(total){
 solved++;
 progress(solved,total);
 const path=root.querySelector?.('.quest-path');
 if(path)paintQuest(path,total);
 const advance=button('next',playableStage?(solved===total?'К финишу':'Следующий этап'):(solved===total?'Завершить':'Дальше'),()=>{
  round++;
  if(round>=total)finish(total);
  else {
   renderRound();
   const heading=root.querySelector?.('.game-question');
   heading?.focus({preventScroll:true});
   heading?.scrollIntoView?.({block:'start',behavior:'instant'});
  }
 });
 playfield.append(advance);
 advance.focus({preventScroll:true});
 if(playableStage)advance.scrollIntoView?.({block:'nearest',behavior:'instant'});
}
function paintQuest(path,total){
 const length=Math.min(10,total);
 path.replaceChildren();
 for(let i=0;i<length;i++)path.append(e('span',i<Math.ceil(solved/total*length)?'visited':'','★'));
}
function questPath(total,parent){
 const path=e('div','quest-path');
 path.setAttribute('aria-hidden','true');
 paintQuest(path,total);
 parent.append(path);
}
function roundFrame(question,type){
 const frame=e('div','round-layout round-'+type);
 if(playableStage)frame.append(cataloguePlay.visual(cfg.id==='sound-train'?'queue':cfg.family,'round-world-art'));
 const brief=e('div','round-brief');
 const heading=e('h2','game-question',question);
 heading.tabIndex=-1;
 brief.append(heading);
 playfield=e('div','round-playfield');
 frame.append(brief,playfield);
 root.replaceChildren(frame);
 return brief;
}
function connectTileDrag(item,destinations,onDrop,hasItem=()=>true) {
 let pointer;
 let dragged=false;
 let handledPointer=false;
 item.addEventListener('pointerdown',event=>{
  if (locked||item.disabled||!hasItem()||event.button!==0||pointer) return;
  dragged=false;
  handledPointer=false;
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
  item.setPointerCapture(event.pointerId);
  window.addEventListener?.('resize',cancel);
 });
 item.addEventListener('pointermove',event=>{
  if (pointer?.id!==event.pointerId) return;
  const x=event.clientX-pointer.x;
  const y=event.clientY-pointer.y;
  if (Math.hypot(x,y)>9) dragged=true;
  if (!dragged) return;
  item.classList.add('tile-dragging');
  item.style.transform='translate('+x+'px,'+y+'px)';
  for (const target of destinations) target.bin.classList.toggle('drop-hover',insideTarget(target.bin,event));
 });
 function insideTarget(bin,event) {
  if (bin.disabled) return false;
  const rect=bin.getBoundingClientRect();
  return event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
 }
 function release(event,drop) {
  if (pointer?.id!==event.pointerId) return;
  pointer=null;
  window.removeEventListener?.('resize',cancel);
  item.classList.remove('tile-dragging');
  item.style.transform='';
  for (const target of destinations) target.bin.classList.remove('drop-hover');
  if (!drop) return;
  handledPointer=true;
  if (!dragged) {
   item.onclick?.(event);
   return;
  }
  const target=destinations.find(({bin})=>insideTarget(bin,event));
  if (target) onDrop(target);
 }
 item.addEventListener('pointerup',event=>release(event,true));
 item.addEventListener('pointercancel',event=>release(event,false));
 item.addEventListener('lostpointercapture',event=>release(event,false));
 function cancel(){
  if(!pointer)return;
  const {id}=pointer;
  release({pointerId:id},false);
  handledPointer=true;
  if(item.hasPointerCapture?.(id))item.releasePointerCapture(id);
 }
 item.addEventListener('click',event=>{
  if (handledPointer&&event.detail>0) event.stopImmediatePropagation();
 },true);
}

let rounds=[],activityCleanup=null,currentExercise,sceneResults=[];
function stopActivity(){activityCleanup?.();activityCleanup=null;}
function completeRound(question){
 if(typeof legacyScenePlay==='undefined'||!legacyScenarios[cfg.id]){
  next(rounds.length);
  return;
 }
 stopActivity();
 locked=false;
 const title=legacyScenarios[cfg.id][1];
 roundFrame(title,'scenario');
 legacyScenePlay.render(cfg,question,playfield,result=>{
  locked=true;
  sceneResults.push(result);
  next(rounds.length);
 });
}
function afterAnswer(q) {
 if(typeof legacyScenePlay==='undefined'&&typeof cataloguePlay!=='undefined'&&cfg.family==='stage'&&q.words){
  playfield.append(cataloguePlay.performance(q.words.join(' '),q.cueArt));
 }
 if (!cfg.route) { completeRound(q); return; }
 const option = q.options?.[q.correct];
 const answer = q.words?.join(cfg.id === 'word-composition' || cfg.id === 'syllable-castle' ? '' : ' ') || option?.text || option || '';
 const words = String(answer).match(/[а-яё]+/giu) || [];
 const word = [q.routeWord,...words].filter(w => w&&w.length >= 2 && w.length <= 12)
  .sort((a,b) => b.length - a.length)[0] || cfg.cover;
 playfield.append(button('next', 'На карту', () => {
  stopActivity();
  locked=false;
  roundFrame('Собери слово по пути к флагу','mission');
  playMission({word, route:cfg.route}, outcome => completeRound(outcome?{...q,...outcome}:q));
 }));
}
function renderRound(){
 stopActivity();locked=false;
 const q=rounds[round];
 const brief=roundFrame(q.prompt||cfg.prompt,cfg.mode);
 progress(solved,rounds.length);
 if(typeof cataloguePlay!=='undefined'){
  if(q.play){cataloguePlay.render(q.play,playfield,()=>completeRound(q));return;}
  if(!playableStage)cataloguePlay.familyMarker(brief);
  if(cfg.id==='sound-delivery'){
   const label=option=>typeof option==='string'?option:option.text;
   const expected=label(q.options[q.correct]);
   const others=shuffle(q.options.filter((_,index)=>index!==q.correct)).slice(0,2).map(label);
   cataloguePlay.render(['one',q.prompt,expected,others.join(',')],playfield,()=>completeRound(q));
   return;
  }
 }
 if(cfg.mode==='mission'){
  playMission(q,outcome=>completeRound(outcome?{...q,...outcome}:q));
  return;
 }
 if(cfg.interaction==='path')questPath(rounds.length,brief);
 const isMemorySequence=cfg.id==='picture-sequence'&&q.visual;
 const clue=e('div','round-clue');
 if(!scene(q,clue)&&q.cue)clue.append(e('div','cue'+(q.cue.length>6?' word':''),q.cue));
 if(clue.children.length)brief.append(clue);
 if(q.auditory){listen(q.speech,brief);const reveal=button('listen','Показать слово',()=>{reveal.textContent=q.speech;});brief.append(reveal);if(!('speechSynthesis' in window)||window.LogoFeedback?.canSpeak?.()===false)reveal.textContent=q.speech;}else if(q.speech&&cfg.settings?.hints!==false)listen(q.speech,brief);
 if(q.words){phrase(q,isMemorySequence?clue:null);return;}
 if(typeof cataloguePlay!=='undefined'){
  const entry=cataloguePlay.legacyEntry(q);
  if(entry){
   if(cfg.id==='last-letter')brief.querySelector('.game-question').textContent='Продолжи цепочку от последней буквы слова';
   if(cfg.id==='word-length')brief.querySelector('.game-question').textContent='Выстрой слова от короткого к длинному';
   cataloguePlay.render(entry,playfield,()=>afterAnswer(q));
   return;
  }
 }
 playActivity(q,()=>afterAnswer(q));
}
function phrase(q,clue){
 const tray=e('div','word-tray phrase-tray');
 const tokens=e('div','tokens phrase-tokens');
 const status=e('p','phrase-status','Перетащи детали на полку или нажимай на них по порядку.');
 status.setAttribute('role','status');
 const positions=q.words.map(()=>null);
 const words=shuffle(q.words.map((text,index)=>({text,index})));
 const slots=[];
 let targetedSlot=null;
 function renderToken(target,item){
  const img=q.visual&&cfg.settings?.mode!=='text'&&picture(item.text);
  target.replaceChildren(...(img?[img]:[]),e('span','',item.text));
 }
 function paint(){
  for(const [index,slot] of slots.entries()){
   const item=positions[index];
   slot.bin.disabled=locked;
   slot.bin.classList.toggle('phrase-placed',!!item);
   slot.bin.classList.remove('phrase-error');
   slot.bin.setAttribute('aria-label','Место '+(index+1)+(item?': '+item.text:', пусто'));
   slot.bin.setAttribute('aria-pressed',String(index===targetedSlot));
   if(item)renderToken(slot.bin,item);
   else slot.bin.textContent=String(index+1);
  }
  for(const item of words){
   const placed=positions.includes(item);
   item.button.disabled=locked||placed;
   item.button.classList.toggle('delivered',placed);
  }
 }
 function place(item,index){
  if(locked||!item||positions[index]===item)return;
  const previous=positions.indexOf(item);
  if(previous>=0)positions[previous]=positions[index];
  positions[index]=item;
  targetedSlot=null;
  paint();
  status.textContent='Деталей на полке: '+positions.filter(Boolean).length+' из '+positions.length+'.';
  if(positions.some(item=>!item))return;
  const wrong=slots.filter(({index})=>positions[index].text!==q.words[index]);
  if(wrong.length){
   mistakes++;
   wrong.forEach(slot=>slot.bin.classList.add('phrase-error'));
   window.LogoFeedback?.answer(false);
   status.textContent='Переставь отмеченные детали.';
   return;
  }
  locked=true;
  paint();
  status.textContent='Собрано! Прочитай вслух.';
  window.LogoFeedback?.answer(true);
  afterAnswer(q);
 }
 for(const [index] of positions.entries()){
  const bin=button('phrase-slot','',()=>{
   if(!positions[index]){
    targetedSlot=targetedSlot===index?null:index;
    status.textContent=targetedSlot===null?'Выбери деталь.':'Выбери деталь для места '+(index+1)+'.';
    paint();
    return;
   }
   positions[index]=null;
   status.textContent='Деталь возвращена на полку для выбора.';
   paint();
  });
  slots.push({bin,index});
  tray.append(bin);
 }
 for(const slot of slots)connectTileDrag(slot.bin,slots,destination=>place(positions[slot.index],destination.index),()=>!!positions[slot.index]);
 for(const item of words){
  item.button=button('token','',()=>{
   const index=targetedSlot??positions.indexOf(null);
   if(index>=0)place(item,index);
  });
  renderToken(item.button,item);
  connectTileDrag(item.button,slots,slot=>place(item,slot.index));
  tokens.append(item.button);
 }
 if(clue){
  const toggle=button('activity-control','Запомнил порядок',()=>{
   const showing=!clue.classList.contains('clue-hidden');
   clue.classList.toggle('clue-hidden',showing);
   clue.setAttribute('aria-hidden',String(showing));
   tray.hidden=tokens.hidden=!showing;
   toggle.textContent=showing?'Показать образец':'Запомнил порядок';
   status.textContent=showing?'Восстанови ряд по памяти.':'Посмотри на картинки и запомни их порядок.';
   if(showing&&cfg.settings?.hints===false)toggle.hidden=true;
  });
  tray.hidden=tokens.hidden=true;
  status.textContent='Посмотри на картинки и запомни их порядок.';
  playfield.append(toggle);
 }
 playfield.append(tray,tokens,status);
 paint();
}
function moveGridFocus(board,event){
 const direction={ArrowLeft: -1,ArrowRight: 1,ArrowUp: -2,ArrowDown: 2}[event.key];
 if(!direction)return;
 const cells=Array.from(board.children).filter(cell=>cell.tagName==='BUTTON');
 const index=cells.indexOf(event.target);
 if(index<0)return;
 const columns=getComputedStyle(board).gridTemplateColumns.split(' ').length;
 const offset=Math.abs(direction)===2?Math.sign(direction)*columns:direction;
 const candidate=cells[index+offset];
 if(!candidate)return;
 event.preventDefault();
 candidate.focus();
}
function memoryDeck(board,deck,status,onPair,onDone,{cardClass,artClass,onStart}){
 let first=null,found=0,busy=false,started=false;
 const cards=[];
 const generation=runId;
 const total=deck.length/2;
 function hide(card){
  card.button.textContent='✦';
  card.button.classList.remove('revealed');
  card.button.setAttribute('aria-label','Закрытая карточка '+card.number);
 }
 function reveal(card){
  const art=cfg.settings?.mode!=='text'&&picture(card.text,artClass);
  const icon=card.icon&&e('span','picture',card.icon);
  card.button.replaceChildren(...(art?[art]:icon?[icon]:[]),e('span','',card.text));
  card.button.classList.add('revealed');
  card.button.setAttribute('aria-label',card.text);
 }
 function flip(card){
  if(busy||card.button.disabled||first===card)return;
  if(!started){started=true;onStart?.();}
  reveal(card);
  if(!first){first=card;return;}
  const previous=first;
  first=null;
  if(previous.pair===card.pair){
   previous.button.disabled=card.button.disabled=true;
   previous.button.classList.add('matched');
   card.button.classList.add('matched');
   found++;
   window.LogoFeedback?.answer(true);
   status.textContent=previous.text===card.text?'Пара найдена! Назови: '+card.text:previous.text+' · '+card.text;
   onPair(found,total);
   if(found===total)onDone(total);
   else cards.find(item=>!item.button.disabled)?.button.focus({preventScroll:true});
  }else{
   busy=true;
   mistakes++;
   window.LogoFeedback?.answer(false);
   status.textContent='Запомни их места и попробуй ещё.';
   timer=setTimeout(()=>{
    if(generation!==runId)return;
    hide(previous);hide(card);busy=false;
   },950);
  }
 }
 for(const [index,item] of deck.entries()){
  const card={...item,number:index+1,button:button(cardClass,'',()=>flip(card))};
  cards.push(card);
  hide(card);
  board.append(card.button);
 }
 board.addEventListener('keydown',event=>moveGridFocus(board,event));
 return function peek(){
  if(started||busy)return false;
  started=busy=true;
  onStart?.();
  for(const card of cards)reveal(card);
  status.textContent='Запомни, где лежат карточки.';
  timer=setTimeout(()=>{
   if(generation!==runId)return;
   for(const card of cards)hide(card);
   status.textContent='Открой две карточки.';
   busy=false;
  },1800);
  return true;
 };
}
function memory(){
 const brief=roundFrame('Найди две одинаковые карточки','memory');
 if(typeof cataloguePlay!=='undefined')cataloguePlay.familyMarker(brief);
 const total=cfg.pairs.length;
 const items=shuffle(cfg.pairs.flatMap((p,pair)=>[
  {text:p.word,icon:p.icon,pair},{text:p.word,icon:p.icon,pair}
 ]));
 const grid=e('div','memory-grid');
 const msg=e('p','game-feedback','Открой две карточки.');
 const score=e('p','activity-counter','Пары 0 из '+total);
 msg.setAttribute('role','status');
 progress(0,total);
 playfield.append(grid,msg);
 brief.append(score);
 const hint=cfg.settings?.hints!==false?button('activity-control','Посмотреть карточки',()=>peek()):null;
 const peek=memoryDeck(grid,items,msg,(found)=>{
  progress(found,total);
  score.textContent='Пары '+found+' из '+total;
 },total=>{
  const close=()=>playfield.append(button('next','Завершить',()=>finish(total)));
  if(typeof legacyScenePlay==='undefined'||!legacyScenarios[cfg.id]){close();return;}
  locked=false;
  roundFrame('Отправь найденные пары в коллекцию','scenario');
  legacyScenePlay.render(cfg,{pairs:cfg.pairs},playfield,result=>{
   locked=true;
   sceneResults.push(result);
   close();
  });
 },{
  cardClass:'memory-card',artClass:'object-art',onStart:()=>{if(hint)hint.disabled=true;}
 });
 if(hint)brief.append(hint);
}
function start(replay){
 stopActivity();
 if(timer!==null)clearTimeout(timer);
 runId++;
 round=0;
 solved=0;
 mistakes=0;
 sceneResults=[];
 locked=false;
 try{
  const hasAuthoredRounds=typeof cataloguePlay!=='undefined'&&Array.isArray(cfg.plays);
  const generated=replay||(hasAuthoredRounds?{rounds:cataloguePlay.rounds(cfg)}:makeExercise(cfg));
  if(!generated.pairs?.length&&!generated.rounds?.length)throw Error('Для этих параметров нет заданий.');
  currentExercise=generated.pairs?{pairs:generated.pairs}:{rounds:replay?generated.rounds:shuffle(generated.rounds)};
  if(cfg.defaultCount&&!replay&&currentExercise.rounds)currentExercise.rounds=currentExercise.rounds.slice(0,cfg.settings?.count||cfg.defaultCount);
 }catch(err){
  root.replaceChildren(e('p','game-feedback',err.message||'Измените настройки упражнения.'));
  return;
 }
 sessionId=window.LogoWorkspace?.newRun();
 if(sessionId&&!guestDemo)window.LogoWorkspace.run(cfg,cfg.settings,'start',sessionId);
 if(currentExercise.pairs){
  cfg.pairs=currentExercise.pairs;
  memory();
  return;
 }
 rounds=currentExercise.rounds;
 if(deliveryEdition){
  const raceRounds=rounds.map(question=>{
   if(!question.play)return question;
   const [,,answer,distractors]=question.play;
   return {...question,options:[answer,...distractors.split(',')],correct:0};
  });
  activityCleanup=deliveryPlayable.mount(root,raceRounds,{
   theme:raceTheme,
   position:cfg.settings?.position,mode:cfg.settings?.mode,progress,
   onMistake:()=>{mistakes++;},
   onFinish:finish
  });
  return;
 }
 renderRound();
}
if(deliveryEdition)document.body.classList.add('delivery-mode');
if(playableStage){
  document.body.classList.add('catalogue-playable');
  document.body.dataset.family=cfg.family;
}
const panel=document.querySelector?.('.game-panel');panel?.setAttribute('data-age',cfg.age||'under10');const theme=artwork?.cover(cfg.id);if(panel&&theme&&!illustrated&&!playableStage){const frame=e('figure','game-theme');const img=e('img','game-theme-art');img.src=theme;img.alt='';img.decoding='async';img.draggable=false;img.onerror=()=>{frame.hidden=true;};frame.append(img);panel.prepend(frame);}$('title').textContent=cfg.name;$('stars').textContent='★'.repeat(cfg.level);
const mode=$('word-mode');
if(pictureMode&&mode){
 mode.hidden=false;mode.onclick=()=>{if(cfg.pictureWords)delete cfg.pictureWords;else cfg.pictureWords=artwork.words;mode.textContent=cfg.pictureWords?'Картинки':'Все слова';mode.setAttribute('aria-pressed',String(!!cfg.pictureWords));start();};
}
window.LogoWorkspace?.attach(cfg,settings=>{applySettings(settings);start();});
start();
