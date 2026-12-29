// Loaded only by mission pages and the advanced catalog.
function playMission(q, complete) {
 const type = q.route || cfg.mechanic;
 const [cue, answer = cue] = q.word.toUpperCase().split(':');
 const difficulty = cfg.settings?.difficulty || 'normal';
 const family=type==='pairs'?'pairs':cfg.level===3?'map':type;
 const area = e('div', 'mission mission-'+family);
 const message = e('p', 'mission-status');
 message.setAttribute('role', 'status');
 const goal = e('div', 'mission-goal');
 const prompt=e('div','mission-prompt');
 const board = e('div', 'mission-board');
 const tools = e('div', 'mission-controls');
 playfield.append(area);
 let done = false;
 function win(outcome) {
  if (done) return;
  done = true;
  locked = true;
  window.LogoFeedback?.answer(true);
  area.classList.add('mission-won');
  message.textContent = 'Готово! Проговори: ' + answer.toLowerCase();
  complete(outcome);
 }
 function miss(text) {
  mistakes++;
  window.LogoFeedback?.answer(false);
  message.textContent = text;
 }
 function tile(text, action, parent = board) {
  const b = button('mission-tile', text, () => {
   if (!done) action(b);
  });
  parent.append(b);
  return b;
 }
 function control(text, action) { return tile(text, action, tools); }
 function sample(items) { return shuffle(items)[0]; }
 const alphabet = Array.from('АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЫЭЮЯ');
 const extra = alphabet.filter(letter => !answer.includes(letter));
 const letters = Array.from(answer);
 const hiddenCue = answer !== cue;
 let clue;
 if (type !== 'pairs' && !q.route && cfg.settings?.mode !== 'text') {
  clue = picture(cue, 'mission-cue-art');
  if (clue) prompt.append(clue);
 }
 prompt.append(goal);
 area.append(prompt, board, tools, message);
 goal.textContent = hiddenCue ? cue + ' → ' + '·'.repeat(answer.length) : answer;
 if (type !== 'pairs' && cfg.settings?.hints !== false && 'speechSynthesis' in window) {
  control('Слушать', () => say(answer.toLowerCase()));
 }
 if (cfg.settings?.hints !== false && hiddenCue) {
  control('Подсказка', () => { goal.textContent = cue + ' → ' + answer; });
 }
 if (type === 'pairs') {
  const count = difficulty === 'easy' ? 3 : difficulty === 'hard' ? 6 : 4;
  const words = [q.word, ...shuffle(cfg.words.filter(w => w !== q.word))].slice(0, count);
  const deck = shuffle(words.flatMap((word, pair) => {
   const [a, b = a] = word.split(':');
   return [{text:a, pair}, {text:b, pair}];
  }));
  board.classList.add('mission-pairs');
  if (cfg.settings?.mode !== 'text' && deck.some(card => artwork?.source(card.text))) {
   board.classList.add('mission-pairs-illustrated');
  }
  goal.textContent='Пары 0 из '+count;
  message.textContent='Открой две карточки.';
  const hint=cfg.settings?.hints!==false?control('Посмотреть карточки',()=>{if(peek())hint.disabled=true;}):null;
  const peek=memoryDeck(board,deck,message,found=>{goal.textContent='Пары '+found+' из '+count;},win,{
   cardClass:'mission-tile',artClass:'mission-pair-art',onStart:()=>{if(hint)hint.disabled=true;}
  });
  return;
 }
 if (cfg.level === 3) {
  expedition(type, answer, board, tools, message, control, tile, win, miss, difficulty);
  return;
 }
 if (type === 'dial') {
  const wheels = letters.map(letter => shuffle([letter, ...shuffle(extra).slice(0, difficulty === 'hard' ? 4 : 2)]));
  const values = wheels.map((wheel, i) => wheel.findIndex(ch => ch !== letters[i]));
  wheels.forEach((wheel, i) => {
   function turn(b,delta){
    if(done)return;
    values[i] = (values[i] + delta + wheel.length) % wheel.length;
    b.textContent = wheel[values[i]];
    b.setAttribute('aria-label', 'Диск ' + (i + 1) + ', ' + b.textContent);
    if (wheels.every((w, j) => w[values[j]] === letters[j])) win();
    else message.textContent='Совпало '+wheels.filter((w,j)=>w[values[j]]===letters[j]).length+' из '+letters.length+'.';
   }
   const disk=tile(wheel[values[i]],b=>turn(b,1));
   disk.setAttribute('aria-label','Диск '+(i+1)+', '+disk.textContent);
   disk.classList.add('dial');
   disk.addEventListener('keydown',event=>{
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();
    turn(disk,event.key==='ArrowRight'?1:-1);
   });
  });
  message.textContent = 'Нажимай на диски, чтобы менять буквы.';
  return;
 }
 if (type === 'swap') {
  let selected = null;
  const mix = difficulty === 'easy' ? [...letters] : shuffle(letters);
  if (difficulty === 'easy') {
   const other = mix.findIndex(letter => letter !== mix[0]);
   [mix[0],mix[other]] = [mix[other],mix[0]];
  }
  if (mix.join('') === answer) mix.push(mix.shift());
  function exchange(first,second){
   if(done||first===second)return;
   [first.textContent,second.textContent]=[second.textContent,first.textContent];
   selected?.classList.remove('chosen');
   selected=null;
   if(board.textContent===answer)win();
   else message.textContent='Меняй буквы, пока слово не соберётся.';
  }
  const keys=mix.map(ch => ({bin:tile(ch, b => {
   if (!selected) {
    selected = b;
    b.classList.add('chosen');
    return;
   }
   if(selected===b){selected.classList.remove('chosen');selected=null;return;}
   exchange(selected,b);
  })}));
  for(const key of keys)connectTileDrag(key.bin,keys,target=>exchange(key.bin,target.bin));
  message.textContent = 'Перетащи одну букву на другую или нажми на обе.';
  return;
 }
 if (type === 'trail') {
  const path = [0,1,2,3,7,6,5,4,8,9,10,11,15,14,13,12];
  if (Math.random() < .5) path.reverse();
  const start = Math.floor(Math.random() * (17 - letters.length));
  const cells = path.slice(start, start + letters.length);
  const choices = Array.from({length:16}, () => sample(difficulty === 'hard' ? alphabet : extra));
  cells.forEach((cell, i) => { choices[cell] = letters[i]; });
  const steps = [];
  board.classList.add('mission-grid');
  const trail=choices.map((ch, index) => tile(ch, b => {
   if (steps.includes(index)) return;
   const last = steps.at(-1);
   if (ch !== letters[steps.length] || (last !== undefined && !neighbors(last, index, 4))) {
    miss('Иди к следующей букве по горизонтали или вертикали.');
    return;
   }
   steps.push(index);
   b.classList.add('chosen');
   paintTrail();
   message.textContent = steps.map(i => choices[i]).join(' · ');
   if (steps.length === letters.length) win({trace:steps.map(cell=>({cell,label:choices[cell]})),columns:4});
  }));
  board.addEventListener('keydown',event=>moveGridFocus(board,event));
  if(typeof cataloguePlay!=='undefined'){
   board.classList.add('mission-draw-trail');
   let drawing=false;
   board.addEventListener('pointerdown',event=>{
    if(event.button!==0||done||!trail.includes(event.target))return;
    drawing=true;
    board.setPointerCapture(event.pointerId);
    event.target.click();
   });
   board.addEventListener('pointermove',event=>{
    if(!drawing||done)return;
    const tile=document.elementFromPoint(event.clientX,event.clientY);
    const index=trail.indexOf(tile);
    const last=steps.at(-1);
    if(index>=0&&last!==undefined&&neighbors(last,index,4)&&choices[index]===letters[steps.length])tile.click();
   });
   for(const name of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(name,()=>{drawing=false;});
  }
  if(difficulty==='easy')trail[cells[0]].classList.add('mission-trail-start');
  control('Отменить шаг', () => {
   if (steps.length) board.children[steps.pop()].classList.remove('chosen');
   paintTrail();
   message.textContent = steps.map(i => choices[i]).join(' · ');
  });
  function paintTrail(){
   if(typeof cataloguePlay==='undefined')return;
   for(const [index,tile] of trail.entries()){
    const position=steps.indexOf(index);
    tile.dataset.trail=position<0?'':String(position+1);
   }
  }
  return;
 }
 let missing = letters.map((ch, i) => i);
 if (type === 'holes') {
  const consonants = ['rain-window','hard-sign','double-ink'].includes(cfg.id);
  missing = missing.filter(i => /[АЕЁИОУЫЭЮЯ]/.test(letters[i]) !== consonants);
 }
 if(!missing.length)missing=letters.map((_,index)=>index);
 const progressLine=e('div','mission-goal mission-word-slots');
 const destinations=[];
 let selectedSlot=null;
 for(const [index,ch] of letters.entries()){
  if(!missing.includes(index)){progressLine.append(e('span','mission-letter-fixed',ch));continue;}
  const bin=button('mission-letter-slot','＿',()=>{
   selectedSlot?.bin.setAttribute('aria-pressed','false');
   selectedSlot=destination;
   bin.setAttribute('aria-pressed','true');
  });
  bin.setAttribute('aria-label','Место '+(index+1));
  bin.setAttribute('aria-pressed','false');
  const destination={bin,index};
  destinations.push(destination);
  progressLine.append(bin);
 }
 area.append(progressLine);
 let filled = 0;
 const choices = shuffle([...missing.map(i => letters[i]), ...shuffle(extra).slice(0, difficulty === 'hard' ? 3 : 1)]);
 if (type === 'reverse') goal.textContent = [...letters].reverse().join('');
 if (type === 'flash') {
  board.hidden = true;
  progressLine.hidden=true;
  const hide = control('Запомнил', () => {
   goal.textContent = 'Вспомни слово';
   clue?.classList.add('mission-cue-concealed');
   hide.hidden = true;
   board.hidden = false;
   progressLine.hidden=false;
  });
  if (cfg.settings?.hints !== false) control('Вспомнить', () => {
   goal.textContent = answer;
   clue?.classList.remove('mission-cue-concealed');
   board.hidden = true;
   progressLine.hidden=true;
   hide.hidden = false;
  });
 }
 function place(b,destination){
  if(done||!destination||destination.bin.disabled||b.disabled)return;
  if (letters[destination.index] !== b.textContent) { miss('Попробуй другую букву.'); return; }
  b.disabled = true;
  destination.bin.disabled=true;
  selectedSlot?.bin.setAttribute('aria-pressed','false');
  selectedSlot=null;
  destination.bin.textContent=b.textContent;
  destination.bin.setAttribute('aria-label','Место '+(destination.index+1)+': '+b.textContent);
  message.textContent='Буква на месте.';
  if (++filled === missing.length) win();
 }
 for(const ch of choices){
  const letter=tile(ch,b=>place(b,selectedSlot||destinations.find(slot=>!slot.bin.disabled)));
  connectTileDrag(letter,destinations,slot=>place(letter,slot));
 }
}

function neighbors(a, b, width) {
 const dx = Math.abs(a % width - b % width);
 const dy = Math.abs(Math.floor(a / width) - Math.floor(b / width));
 return dx + dy === 1;
}

// The perimeter and central cross always stay open. Each obstacle sits off that backbone.
function expedition(type, word, board, tools, message, control, tile, win, miss, difficulty) {
 const wallCount = difficulty === 'easy' ? 1 : difficulty === 'hard' ? 4 : Math.min(4, round + 2);
 const walls = shuffle([6,8,16,18]).slice(0, wallCount);
 const free = shuffle(Array.from({length:23}, (_, i) => i + 1).filter(i => !walls.includes(i)));
 const stops = free.slice(0, word.length);
 const gateKey = free[word.length];
 const water = free.slice(word.length + 1, word.length + 5);
 let position = 0;
 let collected = 0;
 let hasKey = type !== 'key';
 let step = 0;
 let moves = 0;
 let stars = 0;
 const gems = new Set(free.slice(word.length + (type === 'tide' ? 5 : 1)).slice(-3));
 const rewards = e('div', 'mission-rewards');
 tools.append(rewards);
 let queue = [];
 let running=false;
 const footprints=new Set([0]);
 const directions = [[-5,'↑','Вверх','ArrowUp'],[-1,'←','Влево','ArrowLeft'],[1,'→','Вправо','ArrowRight'],[5,'↓','Вниз','ArrowDown']];
 const scenery = {
  'fox-courier':'🪵','mouse-shop':'📦','snow-pilot':'🧊','moon-base':'☄️',
  'bamboo-gate':'🎋','honey-gate':'🌳','owl-night':'🌲','frog-night':'🪷',
  'polar-lab':'🧊','robot-farm':'🌳','storm-rescue':'🌪️','deep-dive':'🪸'
 };
 const cells = [];
 board.classList.add('mission-grid');
 board.style.gridTemplateColumns = 'repeat(5, minmax(0,1fr))';
 const status = e('div', 'mission-route');
 tools.append(status);
 const isClosed = i => type === 'tide' && water.includes(i) && step % 2 === 0;
 function draw() {
  rewards.textContent = 'Ходы ' + moves + '   ·   ' + '★'.repeat(stars) + '☆'.repeat(3-stars);
  cells.forEach((b, i) => {
   const target = stops.indexOf(i);
   const covered = type === 'fog' && step > 0 && !neighbors(position, i, 5);
   let label = '';
   if (walls.includes(i)) label = scenery[cfg.id] || '🪨';
   else if (i === 24) label = '🏁';
   else if (!hasKey && i === gateKey) label = '🔑';
   else if (target >= collected) label = word[target];
   else if (gems.has(i)) label = '⭐';
   else if (isClosed(i)) label = cfg.id === 'kite-wind' ? '💨' : cfg.id === 'storm-rescue' ? '⛈️' : '🌊';
   if (covered) label = '·';
   if (i === position) label = cfg.icon === '✦' ? '🧭' : cfg.icon;
   b.textContent = label;
   b.className = 'mission-tile' + (i === position ? ' hero' : '');
   if (!covered&&i!==position&&footprints.has(i)) b.classList.add('route-visited');
   if (!covered && walls.includes(i)) b.classList.add('obstacle');
   if (isClosed(i)) b.classList.add('closed');
   b.setAttribute('aria-label',(i===position?'Ты здесь. ':'')+'Клетка '+(i+1)+(label?' · '+label:''));
  });
  let preview = position;
  for (const delta of queue) {
   const next = preview + delta;
   if (!cells[next] || !neighbors(preview, next, 5) || walls.includes(next)) {
    message.textContent = 'Программа упирается в препятствие. Сотри лишний шаг.';
    break;
   }
   cells[next].classList.add('planned');
   preview = next;
  }
  status.textContent = (hasKey ? '' : '🔑 ') + word.slice(0, collected) + ' · ' +
   (word[collected] || '🏁') + ' ' + queue.map(delta => directions.find(d => d[0] === delta)[1]).join('');
 }
 function move(delta) {
  const next = position + delta;
  if (delta && (next < 0 || next > 24 || !neighbors(position, next, 5) || walls.includes(next) || isClosed(next))) {
   miss('Путь закрыт. Найди обход.');
   return false;
  }
  position = next;
  footprints.add(position);
  step++;
  moves++;
  if (gems.delete(position)) {
   stars++;
   window.LogoFeedback?.answer(true);
  }
  if (position === gateKey) hasKey = true;
  const target = stops.indexOf(position);
  if (target >= collected && word[target] === word[collected]) {
   [stops[target], stops[collected]] = [stops[collected], stops[target]];
   collected++;
   window.LogoFeedback?.answer(true);
  }
  message.textContent = '';
  if (position === 24) {
   if (collected === word.length && hasKey) {
    win();
    message.textContent += ' Звёзд на маршруте: ' + stars + ' из 3.';
    return false;
   }
   message.textContent = hasKey ? 'Сначала собери слово.' : 'Ещё нужен ключ.';
  }
  return true;
 }
 function command(delta) {
  if(locked||running)return;
  if (type === 'code') {
   if (queue.length < 8) queue.push(delta);
   else message.textContent = 'Запусти программу из восьми шагов.';
  } else move(delta);
  draw();
 }
 for (let i = 0; i < 25; i++) {
  cells.push(tile('', () => {
   if (neighbors(position, i, 5)) command(i - position);
   else message.textContent = 'Выбери соседнюю клетку или стрелку.';
  }));
 }
 for (const [delta,arrow,label] of directions) control(arrow,()=>command(delta)).setAttribute('aria-label',label);
 function keyboard(event){
  const direction=directions.find(entry=>entry[3]===event.key);
  if(!direction)return;
  event.preventDefault();
  command(direction[0]);
 }
 tools.addEventListener('keydown',keyboard);
 board.addEventListener('keydown',keyboard);
 if (type === 'code') {
  const erase=control('Стереть',()=>{if(!running){queue.pop();message.textContent='';draw();}});
  const launch=control('Пуск',()=>{
   if(running||!queue.length)return;
   running=true;
   launch.disabled=erase.disabled=true;
   const delay=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:145;
   function execute(){
    const continued=move(queue.shift());
    if(!continued||!queue.length){
     queue=[];
     running=false;
     launch.disabled=erase.disabled=locked;
     draw();
     return;
    }
    draw();
    timer=setTimeout(execute,delay);
   }
   execute();
  });
 }
 if (type === 'tide') control('Ждать', () => command(0));
 if (type === 'fog') control('Карта', () => { step = 0; draw(); });
 const rule = {
  code: 'Набери шаги стрелками и нажми «Пуск».',
  tide: 'Преграды исчезают через ход. Можно ждать.',
  fog: 'Запомни поле до первого шага.',
  key: 'Возьми ключ до финиша.'
 };
 const instructions = e('p', 'mission-rule', (rule[type] || 'Собери звёзды по пути.') + ' Буквы по порядку → 🏁');
 tools.append(instructions);
 draw();
}
