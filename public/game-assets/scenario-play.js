// The scene consumes the result of the exercise. It never replaces its answer
// validation or credits a second exercise when an object is placed.
const legacyScenePlay = (() => {
 const listed = value => value.split(' / ');
 const nameOf = item => typeof item==='string'?item:item?.text;
 const wordAtEnd = value => value?.split(':').at(-1)?.trim();
 const normalize = value => value?.replace(/^[\p{Extended_Pictographic}\s]+/u,'').trim();

 function extract(question, game) {
  const {options,correct,play,word,words,pairs,chain,cueArt,speech,cue}=question;
  const [type,,first,second]=play||[];
  const split=value=>Array.isArray(value)?value:(value||'').split(',').filter(Boolean);
  let items=[];
  if(pairs)items=pairs.map(item=>item.word);
  else if(words)items=words;
  else if(chain)items=chain.gaps.map(index=>chain.sequence[index]);
  else if(['build','scene','queue','draw'].includes(type))items=split(first);
  else if(type==='sort')items=split(second).map(item=>item.split('~')[0]);
  else if(type==='dress')items=split(first).map(item=>item.split('~')[0]);
  else if(type==='fill')items=[first.replace('_',second)];
  else if(word)items=[wordAtEnd(word)];
  else if(play)items=[first];
  else if(options)items=[nameOf(options[correct])];
  items=items.map(item=>normalize(String(item??''))).filter(Boolean);
  const choice=items[0]||normalize(speech)||game.cover;
  const subject=cueArt||speech||choice;
  const phrase=words?.join(' ')||(type==='scene'?items.join(' '):'');
  const image=([subject,choice,game.cover].find(term=>artwork?.source(term)))||game.cover;
  const alternatives=(options||[]).map(nameOf).filter(term=>term&&term!==choice);
  const soundCard=['sound-train','sound-compare','word-position','first-letter','last-letter','sound-lab','sound-pairs'].includes(game.id);
  const assembly=['word-builder','letter-workshop','bridge','word-composition','syllable-castle'].includes(game.id);
  const literal=soundCard&&subject!==choice?subject:assembly&&words?.length?words.join(''):'';
  return {choice,items:items.length?items:[choice],subject,phrase,literal,image,alternatives,cue:normalize(cue),question};
 }

 function choicesFor(id, result, labels, game) {
  const letters=game.target?.toLowerCase();
  if((id==='sound-hunt'||id==='harvest')&&letters){
   const place=result.choice.toLowerCase().indexOf(letters);
   if(place>=0){
    const positions=['В начале слова','В середине слова','В конце слова'];
    const index=place===0?0:place===result.choice.length-letters.length?2:1;
    return {answer:positions[index],labels:positions,clue:'В какой ящик отправится карточка по первой позиции буквы '+game.target+'?'};
   }
  }
  if(id==='sound-train')return {
   answer:result.choice,labels:[result.choice,...result.alternatives],clue:'Направь вагон к позиции буквы в слове «'+result.subject+'».'
  };
  if(['first-letter','sound-pairs','word-category','sound-compare','word-position'].includes(id)){
   return {answer:result.choice,labels:[result.choice,...result.alternatives.slice(0,2)]};
  }
  return {answer:labels[0],labels};
 }
 function glyph(id,cls='scenario-symbol') {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.classList.add(cls);
  svg.setAttribute('viewBox','0 0 96 96');
  svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS('http://www.w3.org/2000/svg','use');
  use.setAttribute('href','/game-assets/play-art/world.svg#'+id);
  svg.append(use);
  return svg;
 }
 const iconButton=(label,icon,action,cls='scenario-action')=>{
  const control=button(cls,'',action);
  control.append(glyph(icon,'scenario-action-icon'),e('span','',label));
  return control;
 };
 function artifact(result,game) {
  const token=e('div','scenario-artifact');
  const image=game.settings?.mode!=='text'&&picture(result.image,'scenario-picture');
  if(image)token.append(image);
  const literal=result.literal||result.phrase||result.items.slice(0,4).join(' · ');
  token.append(e('span','',literal));
  return token;
 }
 function recap(results,game) {
  const definition=legacyScenarios[game.id];
  if(!definition||!results.length)return null;
  const area=e('section','scenario-recap');
  area.setAttribute('aria-label','Итог игрового задания');
  area.append(glyph(definition[4]),e('strong','',definition[3]));
  const list=e('div','scenario-recap-items');
  for(const item of [...new Map(results.map(result=>[result.literal||result.choice,result])).values()].slice(0,4)){
   list.append(artifact(item,game));
  }
  area.append(list);
  return area;
 }
 function render(game,question,host,onDone) {
  const definition=legacyScenarios[game.id];
  if(!definition)return false;
  const [kind,title,targets,closing,icon]=definition;
  const labels=listed(targets);
  const result=extract(question,game);
  const frame=e('section','scenario-field scenario-'+kind);
  frame.dataset.scenario=game.id;
  frame.dataset.interaction=kind;
  frame.style.setProperty('--scenario-hue',String([...game.id].reduce((n,c)=>(n*31+c.codePointAt(0))%360,0)));
  const panorama=artwork?.cover(game.id);
  if(panorama){
   const img=e('img','scenario-panorama');
   img.src=panorama;
   img.alt='';
   img.draggable=false;
   frame.append(img);
  }
  const header=e('div','scenario-heading');
  header.append(glyph(icon),e('h3','',title));
  const status=e('p','scenario-message');
  status.setAttribute('role','status');
  const control=e('div','scenario-controls');
  frame.append(header,control,status);
  host.append(frame);
  let done=false;
  const display=message=>{status.textContent=message;};
  const ctx={game,control,result,labels,icon,display,frame,
   done:()=>done,
   finish:()=>{
    if(done)return;
    done=true;
    frame.classList.add('scenario-done');
    for(const element of control.querySelectorAll('button'))if(!element.hasAttribute('data-replay'))element.disabled=true;
    display(closing);
    onDone(result);
   }
  };
  const interactions={
   cargo:()=>deliver(ctx),wagon:()=>deliver(ctx,true),album:()=>album(ctx),
   evidence:()=>evidence(ctx),restore:()=>restore(ctx),
   grow:()=>twoActions(ctx,'Установить: '+labels[0].toLowerCase(),icon==='flower'?'Полить':'Закрепить'),
   recipe:()=>twoActions(ctx),winch:()=>twoActions(ctx),
   join:()=>join(ctx),stamp:()=>stamp(ctx),launch:()=>launch(ctx),
   switch:()=>switchPanel(ctx),route:()=>route(ctx),trail:()=>trail(ctx),
   stage:()=>show(ctx,false),film:()=>show(ctx,true),gate:()=>gate(ctx),scan:()=>scan(ctx)
  };
  if(!inspectLetters(ctx,interactions[kind]))interactions[kind]();
  frame.querySelector('button')?.focus({preventScroll:true});
  frame.scrollIntoView?.({block:'nearest',behavior:'instant'});
  return true;
 }

 function inspectLetters({game,control,result,display},continueScene){
  if(!['vowel-count','consonant-count','letter-count'].includes(game.id))return false;
  const word=result.question.speech||result.question.cueArt||result.question.cue?.split('\n').at(-1);
  if(!/^[а-яё]+$/iu.test(word||''))return false;
  const letters=[...word.toLowerCase()];
  const pattern=game.id==='vowel-count'?/[аеёиоуыэюя]/u:game.id==='consonant-count'?/[бвгджзйклмнпрстфхцчшщ]/u:/[а-яё]/u;
  const expected=letters.filter(letter=>pattern.test(letter)).length;
  if(Number(result.choice)!==expected)return false;
  const tray=e('div','scenario-letter-check');
  const picked=new Set();
  letters.forEach((letter,index)=>{
   const tile=button('scenario-tile',letter,()=>{
    if(!pattern.test(letter)){
     display('Эта буква не входит в нужную группу.');
     return;
    }
    if(picked.has(index))return;
    picked.add(index);
    tile.disabled=true;
    tile.classList.add('scenario-landed');
    display('Отмечено: '+picked.size+' из '+expected+'.');
    if(picked.size===expected){
     tray.classList.add('scenario-verified');
     continueScene();
    }
   });
   tray.append(tile);
  });
  control.append(tray);
  display(game.id==='vowel-count'?'Отметь все гласные.':game.id==='consonant-count'?'Отметь все согласные.':'Отметь каждую букву, чтобы сверить счёт.');
  return true;
 }

 function deliver(ctx,wagon=false) {
  const {game,control,result,labels,icon,display,finish,done}=ctx;
  const destination=choicesFor(game.id,result,labels,game);
  const card=iconButton('Взять карточку',icon,()=>select(true),'scenario-cargo');
  card.append(artifact(result,game));
  const docks=e('div','scenario-docks');
  const move=wagon?mover(ctx):null;
  let held=false;
  const targets=shuffle([...new Set(destination.labels)]).map(label=>{
   const bin=iconButton(label,icon,()=>{
    if(!held){display('Сначала возьми карточку.');return;}
    drop(label,bin);
   },'scenario-dock');
   docks.append(bin);
   return {bin,label};
  });
  connectTileDrag(card,targets,target=>drop(target.label,target.bin));
  control.append(card,docks);
  display(destination.clue||(wagon?'Возьми карточку и переведи стрелку к нужному вагону.':'Перетащи карточку на место или выбери её и нажми на цель.'));
  function select(value){
   held=value;
   card.setAttribute('aria-pressed',String(value));
  }
  function drop(label,bin) {
   if(done())return;
   if(label!==destination.answer){
    display('Сверь карточку с нужной подписью и попробуй ещё.');
    select(true);
    return;
   }
   select(false);
   card.classList.add('scenario-used');
   bin.append(artifact(result,game));
   bin.classList.add('scenario-landed');
   if(move)move(84);
   finish();
  }
 }

 function restore(ctx){
  const {control,game,result,display,finish,icon}=ctx;
  const original=result.question.visual||[result.choice];
  const field=e('div','scenario-docks');
  const item=iconButton('Взять пропавший предмет',icon,()=>{selected=true;item.setAttribute('aria-pressed','true');},'scenario-cargo');
  item.append(artifact(result,game));
  let selected=false;
  const targets=original.map((term,index)=>{
   const bin=button('scenario-dock',term===result.choice?'Место '+(index+1):term,()=>{
    if(selected)drop(term,bin);
    else display('Сначала возьми пропавший предмет.');
   });
   if(term!==result.choice){
    const pictureNode=picture(term,'scenario-picture');
    if(pictureNode)bin.prepend(pictureNode);
   }
   field.append(bin);
   return {bin,term};
  });
  connectTileDrag(item,targets,({term,bin})=>drop(term,bin));
  control.append(item,field);
  display('Верни предмет туда, где он стоял.');
  function drop(term,bin){
   if(term!==result.choice){display('Это место уже занято.');return;}
   bin.replaceChildren(artifact(result,game));
   item.classList.add('scenario-used');
   finish();
  }
 }

 function album(ctx) {
  const {result,game,control,display,finish,icon}=ctx;
  if(!result.question.pairs){deliver(ctx);return;}
  const rack=e('div','scenario-docks');
  const page=iconButton('Страница альбома',icon,()=>{
   if(held)place(held);
   else display('Сначала возьми одну из найденных карточек.');
  },'scenario-dock scenario-album-sheet');
  const target={bin:page};
  let held,placed=0;
  for(const word of result.items){
   const card=iconButton(word,icon,()=>{
    held?.card.setAttribute('aria-pressed','false');
    held={card,word};
    card.setAttribute('aria-pressed','true');
   },'scenario-cargo');
   const row={...result,items:[word],image:word};
   card.append(artifact(row,game));
   connectTileDrag(card,[target],()=>place({card,word}));
   rack.append(card);
  }
  control.append(rack,page);
  display('Перенеси найденные слова в альбом: можно перетащить или выбрать карточку и страницу.');
  function place({card,word}){
   if(card.disabled)return;
   if(held?.card===card)held=null;
   card.disabled=true;
   card.setAttribute('aria-pressed','false');
   card.classList.add('scenario-used');
   page.append(artifact({...result,items:[word],image:word},game));
   placed++;
   if(placed===result.items.length)finish();
   else display('В альбоме: '+placed+' из '+result.items.length+'.');
  }
 }

 function mover(ctx) {
  const rail=e('div','scenario-track');
  const object=glyph(ctx.icon,'scenario-traveler');
  rail.append(object);
  ctx.control.append(rail);
  return (position,fraction=0)=>{
   rail.style.setProperty('--scenario-x',position+'%');
   rail.style.setProperty('--scenario-y',fraction+'px');
  };
 }
 function handoff(ctx,fromLabel,toLabel,arrive) {
  const {control,game,result,icon,display}=ctx;
  const rack=e('div','scenario-docks');
  let selected=false;
  const from=iconButton(fromLabel,icon,()=>{
   selected=true;
   from.setAttribute('aria-pressed','true');
   display('Теперь выбери место: '+toLabel.toLowerCase()+'.');
  },'scenario-cargo');
  from.append(artifact(result,game));
  const to=iconButton(toLabel,icon,()=>{
   if(selected)drop();
   else display('Перенеси сюда карточку или сначала выбери её.');
  },'scenario-dock');
  connectTileDrag(from,[{bin:to}],drop);
  rack.append(from,to);
  control.append(rack);
  function drop(){
   if(from.disabled)return;
   from.disabled=to.disabled=true;
   from.classList.add('scenario-used');
   to.classList.add('scenario-landed');
   to.append(artifact(result,game));
   arrive();
  }
 }
 function launch(ctx){
  const {control,labels,icon,finish,display}=ctx;
  const move=mover(ctx);
  handoff(ctx,'Взять готовую деталь',labels[1],()=>{
   display('Деталь на месте. Проверь конструкцию.');
   run.disabled=false;
   run.focus();
  });
  const run=iconButton(labels[0],icon,()=>{
   move(86);
   finish();
  });
  run.disabled=true;
  control.append(run);
 }
 function twoActions(ctx,firstName=ctx.labels[0],lastName=ctx.labels[1]) {
  const {control,display,finish,icon}=ctx;
  const move=mover(ctx);
  handoff(ctx,'Взять предмет',firstName,()=>{
   last.disabled=false;
   move(49,-12);
   display('Теперь: '+lastName.toLowerCase()+'.');
   last.focus();
  });
  const last=iconButton(lastName,icon,()=>{
   move(86);
   finish();
  });
  last.disabled=true;
  control.append(last);
 }
 function route(ctx) {
  const {labels,control,result,game,display,finish,icon,done}=ctx;
  const board=e('div','scenario-map');
  const flipped=Math.random()<.5;
  const cell=index=>flipped?11-index:index;
  const stops=[cell(9),cell(6),cell(3)];
  const walls=new Set([cell(1),cell(5),cell(7)]);
  const gate=cell(10);
  const changes=game.family==='phase';
  let position=cell(8), next=0, beat=0;
  const traveler=glyph(icon,'scenario-map-actor');
  traveler.classList.add('scenario-symbol');
  const blocks=Array.from({length:12},(_,index)=>{
   const stop=stops.indexOf(index);
   const tile=button('scenario-map-tile',stop<0?'':String(stop+1),()=>move(index));
   tile.dataset.cell=String(index);
   if(walls.has(index))tile.classList.add('scenario-map-wall');
   if(stop>=0)tile.classList.add('scenario-map-stop');
   tile.setAttribute('aria-label',stop>=0?labels[stop]:walls.has(index)?'Препятствие':'Клетка '+(index+1));
   board.append(tile);
   return tile;
  });
  board.append(traveler);
  control.append(board);
  if(changes)control.append(button('activity-control','Подождать один ход',()=>{
   beat++;
   paint();
  }));
  board.addEventListener('keydown',event=>{
   const shifts={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1};
   if(!Object.hasOwn(shifts,event.key))return;
   event.preventDefault();
   move(position+shifts[event.key]);
  });
  paint();
  function adjacent(a,b){
   return Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4))===1;
  }
  function move(index) {
   if(done()||index<0||index>=blocks.length)return;
   if(!adjacent(position,index)){display('Переходи на соседнюю клетку.');return;}
   if(walls.has(index)){display('Здесь препятствие. Обойди его.');return;}
   if(changes&&index===gate&&beat%2===0){display('Проход закрыт. Подожди один ход или обойди.');return;}
   if(stops.indexOf(index)>next){display('Сначала: '+labels[next]+'.');return;}
   position=index;
   beat++;
   if(position===stops[next]){
    blocks[position].classList.add('scenario-landed');
    next++;
    if(next===stops.length){
     paint();
     control.append(artifact(result,game));
     finish();
     return;
    }
   }
   paint();
   blocks[position].focus({preventScroll:true});
  }
  function paint() {
   traveler.style.setProperty('--map-x',((position%4+.5)*25)+'%');
   traveler.style.setProperty('--map-y',((Math.floor(position/4)+.5)*100/3)+'%');
   for(const [index,tile] of blocks.entries()){
    tile.classList.toggle('scenario-map-near',adjacent(position,index));
    tile.classList.toggle('scenario-map-current',position===index);
    tile.classList.toggle('scenario-map-closed',changes&&index===gate&&beat%2===0);
   }
   if(next<stops.length)display('Следующая остановка: '+labels[next]+'.');
  }
 }
 function stamp(ctx) {
  const {control,result,game,icon,labels,finish,display}=ctx;
  const material=artifact(result,game);
  const handle=iconButton(labels[1],icon,()=>{
   material.classList.add('scenario-stamped');
   finish();
  });
  handle.disabled=true;
  handoff(ctx,labels[0],'Положить на стол',()=>{
   handle.disabled=false;
   display('Материал готов. Нажми на '+labels[1].toLowerCase()+'.');
   handle.focus();
  });
  control.append(material,handle);
 }
 function join(ctx){
  const {game,control,result,display,finish}=ctx;
  if(game.id==='last-letter'&&result.subject){
   const letter=result.subject.toLowerCase().at(-1);
   const examples=exerciseWords.filter(item=>item.word!==result.subject&&item.word.length<=7&&artwork?.source(item.word));
   const next=examples.find(item=>item.word.startsWith(letter));
   if(next){
    const wrong=examples.find(item=>!item.word.startsWith(letter));
    control.append(artifact({...result,items:[result.subject]},game));
    for(const word of shuffle([next.word,...(wrong?[wrong.word]:[])])){
     control.append(button('scenario-action',word,()=>{
      if(word!==next.word){display('Начальная буква должна совпасть с последней буквой предыдущего слова.');return;}
      control.append(artifact({...result,items:[result.subject,word],image:word},game));
      finish();
     }));
    }
    return;
   }
  }
  deliver(ctx);
 }
 function switchPanel(ctx) {
  const {control,result,game,icon,labels,finish}=ctx;
  const panel=e('div','scenario-switch-panel');
  const toggle=iconButton(labels[0],icon,()=>{
   toggle.setAttribute('aria-pressed','true');
   panel.replaceChildren(e('strong','',labels[1]),artifact(result,game));
   const previous=result.question.word?.includes(':')?result.question.word.split(':')[0]:result.cue;
   if(previous&&previous!==result.choice)panel.append(e('span','scenario-comparison',previous+' → '+result.choice));
   panel.classList.add('scenario-landed');
   finish();
  });
  toggle.setAttribute('aria-pressed','false');
  panel.append(glyph(icon));
  control.append(panel,toggle);
 }
 function gate(ctx) {
  const {control,result,game,icon,labels,finish,display}=ctx;
  const opening=e('div','scenario-gate-opening');
  opening.append(artifact(result,game),e('span','scenario-door scenario-door-left'),e('span','scenario-door scenario-door-right'));
  const key=iconButton('Взять ключ',icon,()=>{
   key.disabled=true;
   latch.disabled=false;
   display('Ключ готов. Нажми на замок.');
   latch.focus();
  });
  const latch=iconButton('Открыть: '+labels[1].toLowerCase(),icon,()=>{
   opening.classList.add('scenario-open');
   finish();
  });
  latch.disabled=true;
  control.append(opening,key,latch);
 }
 function evidence(ctx) {
  const {control,result,game,icon,labels,finish,display}=ctx;
  const board=e('div','scenario-switch-panel');
  if(result.cue)board.append(e('p','scenario-clue',result.cue));
  const tile=iconButton('Прикрепить ответ',icon,()=>{
   board.append(artifact(result,game));
   tile.disabled=true;
   confirm.disabled=false;
   display('Улика на доске. Сверь её с заданием.');
   confirm.focus();
  });
  const confirm=iconButton('Подтвердить',icon,finish);
  confirm.disabled=true;
  board.setAttribute('aria-label',labels[0]);
  control.append(board,tile,confirm);
 }
 function scan(ctx) {
  const {control,result,game,display,finish,icon}=ctx;
  const board=e('div','scenario-docks scenario-scan-grid');
  const hit=Math.floor(Math.random()*3);
  const patches=Array.from({length:3},(_,index)=>{
   const patch=iconButton('Осмотреть участок '+(index+1),'window',()=>{
    patch.disabled=true;
    patch.classList.add('scenario-revealed');
    if(hit===index){
     patch.replaceChildren(artifact(result,game));
     confirm.disabled=false;
     display('Находка открылась. Зафиксируй её.');
     confirm.focus();
    }else{
     patch.replaceChildren(e('span','','Здесь пусто'));
     display('Осмотри другой участок.');
    }
   },'scenario-dock');
   board.append(patch);
   return patch;
  });
  const confirm=iconButton('Зафиксировать находку',icon,finish);
  confirm.disabled=true;
  control.append(board,confirm);
  display('Открой участки сцены, чтобы найти результат задания.');
  board.addEventListener('pointermove',event=>{
   const bounds=board.getBoundingClientRect();
   board.style.setProperty('--beam-x',(event.clientX-bounds.left)+'px');
   board.style.setProperty('--beam-y',(event.clientY-bounds.top)+'px');
  });
  board.addEventListener('keydown',event=>{
   if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
   const direction=event.key==='ArrowRight'?1:-1;
   const start=patches.indexOf(event.target);
   if(start<0)return;
   event.preventDefault();
   for(let index=start+direction;index>=0&&index<patches.length;index+=direction){
    if(!patches[index].disabled){patches[index].focus();break;}
   }
  });
 }
 function show(ctx,montage) {
  const {control,result,game,icon,finish,display}=ctx;
  const scene=e('figure','scenario-theatre');
  const set=e('div','scenario-set');
  const hero=glyph(icon,'scenario-performer');
  const line=e('figcaption','scenario-caption');
  const frames=montage?result.items.slice(0,6):[result.phrase||result.items.join(' · ')];
  const film=e('div','scenario-film');
  scene.append(set,film,line);
  film.setAttribute('aria-label','Готовая последовательность');
  const watch=iconButton(montage?'Показать кадры':'Разыграть сцену',icon,()=>{
   if(frameIndex===frames.length){
    frameIndex=0;
    film.replaceChildren();
   }
   const text=frames[frameIndex++];
   const performance=!montage&&result.phrase&&typeof cataloguePlay!=='undefined'?cataloguePlay.performance(text,result.image):null;
   set.replaceChildren(...(performance?[performance]:[hero,artifact({...result,phrase:text},game)]));
   line.textContent=text;
   film.append(e('span','',text));
   hero.classList.remove('scenario-acting');
   if(hero.isConnected)hero.getBoundingClientRect();
   hero.classList.add('scenario-acting');
   if(frameIndex===frames.length){
    watch.textContent='Показать ещё раз';
    finish();
   }else{
    watch.textContent='Следующий кадр';
    display('Кадр '+frameIndex+' из '+frames.length+'.');
   }
  });
  watch.dataset.replay='true';
  let frameIndex=0;
  control.append(scene,watch);
 }

 function trail(ctx) {
  const {control,result,display,finish,game}=ctx;
  if(result.question.trace?.length){
   replayTrail(ctx);
   return;
  }
  const words=result.question.words?.length?result.question.words:result.items;
  const letters=words.length>1?words.slice(0,6):[...String(words[0]).replace(/[^\p{L}\p{N}]/gu,'')].slice(0,6);
  if(!letters.length)letters.push(result.choice);
  const order=[0,1,2,5,4,3,6,7,8].slice(0,letters.length);
  const mirrored=Math.random()<.5;
  if(mirrored)for(let i=0;i<order.length;i++)order[i]=8-order[i];
  const board=e('div','scenario-trail');
  const selected=[];
  const marker=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS('http://www.w3.org/2000/svg','polyline');
  marker.setAttribute('viewBox','0 0 3 3');
  marker.setAttribute('preserveAspectRatio','none');
  marker.setAttribute('aria-hidden','true');
  marker.append(path);
  const tiles=Array.from({length:9},(_,index)=>{
   const value=letters[order.indexOf(index)]||'·';
   const tile=button('scenario-tile',value,()=>step(index));
   tile.dataset.trailIndex=String(index);
   return tile;
  });
  const undo=button('activity-control','Отменить шаг',()=>{
   selected.pop();update();
  });
  const travel=button('activity-control','Пройти по следу',()=>{
   board.classList.add('scenario-trail-complete');
   control.append(artifact(result,game));
   finish();
  });
  board.append(marker,...tiles);
  board.addEventListener('keydown',event=>moveGridFocus(board,event));
  control.append(board,undo,travel);
  let drawing=false;
  board.addEventListener('pointerdown',event=>{
   if(ctx.done()||event.button!==0)return;
   const tile=event.target.closest('[data-trail-index]');
   if(!tile)return;
   drawing=true;
   board.setPointerCapture(event.pointerId);
   step(Number(tile.dataset.trailIndex));
  });
  board.addEventListener('pointermove',event=>{
   if(!drawing||ctx.done())return;
   const tile=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-trail-index]');
   if(tile&&board.contains(tile))step(Number(tile.dataset.trailIndex),true);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(type,()=>{drawing=false;});
  update();
  function step(index,quiet=false){
   if(ctx.done()||selected.includes(index)||selected.length===order.length)return;
   if(index!==order[selected.length]){
    if(!quiet)display('Продолжи след со следующего элемента.');
    return;
   }
   selected.push(index);
   update();
  }
  function update(){
   for(const [index,tile] of tiles.entries()){
    tile.classList.toggle('scenario-landed',selected.includes(index));
    tile.classList.toggle('scenario-first',index===order[0]&&!selected.length);
   }
   path.setAttribute('points',selected.map(i=>(i%3+.5)+','+(Math.floor(i/3)+.5)).join(' '));
   undo.disabled=!selected.length;
   travel.disabled=selected.length!==order.length;
   display(selected.length?'На следе: '+letters.slice(0,selected.length).join(' · '):'Соедини элементы «'+letters.join(' · ')+'» от отмеченного начала.');
  }
 }
 function replayTrail({control,result,game,icon,finish}) {
  const {trace,columns}=result.question;
  const map=e('div','scenario-trail scenario-trail-replay');
  map.style.setProperty('--trail-columns',String(columns));
  const line=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS('http://www.w3.org/2000/svg','polyline');
  line.setAttribute('viewBox','0 0 '+columns+' '+columns);
  line.setAttribute('preserveAspectRatio','none');
  line.setAttribute('aria-hidden','true');
  path.setAttribute('points',trace.map(({cell})=>(cell%columns+.5)+','+(Math.floor(cell/columns)+.5)).join(' '));
  line.append(path);
  const traveled=new Map(trace.map(({cell,label})=>[cell,label]));
  for(let cell=0;cell<columns**2;cell++){
   const chosen=traveled.has(cell);
   map.append(e('span','scenario-tile'+(chosen?' scenario-landed':''),traveled.get(cell)||'·'));
  }
  const actor=glyph(icon,'scenario-trace-actor');
  map.append(line,actor);
  const place=cell=>{
   actor.style.setProperty('--trace-x',((cell%columns+.5)*100/columns)+'%');
   actor.style.setProperty('--trace-y',((Math.floor(cell/columns)+.5)*100/columns)+'%');
  };
  place(trace[0].cell);
  control.append(map,iconButton('Пройти по нарисованному пути',icon,event=>{
   event.currentTarget.disabled=true;
   map.classList.add('scenario-trail-complete');
   const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   const advance=index=>{
    if(!map.isConnected)return;
    place(trace[index].cell);
    if(index===trace.length-1){
     control.append(artifact(result,game));
     finish();
    }else{
     timer=setTimeout(()=>advance(index+1),125);
    }
   };
   advance(reduced?trace.length-1:0);
  }));
 }
 return {extract,render,recap};
})();
