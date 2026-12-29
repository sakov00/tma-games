// Loaded only by mission pages and the advanced catalog.
function playMission(q, complete) {
 const type = q.route || cfg.mechanic;
 const [cue, answer = cue] = q.word.toUpperCase().split(':');
 const difficulty = cfg.settings?.difficulty || 'normal';
 const area = e('div', 'mission');
 const message = e('p', 'mission-status');
 message.setAttribute('role', 'status');
 const goal = e('div', 'mission-goal');
 const board = e('div', 'mission-board');
 const tools = e('div', 'mission-controls');
 root.append(area);
 let done = false;
 function win() {
  if (done) return;
  done = true;
  locked = true;
  window.LogoFeedback?.answer(true);
  area.classList.add('mission-won');
  message.textContent = 'Готово! Проговори: ' + answer.toLowerCase();
  complete();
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
  if (clue) area.append(clue);
 }
 area.append(goal, board, tools, message);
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
  let first = null;
  let found = 0;
  let waiting = false;
  board.classList.add('mission-pairs');
  if (cfg.settings?.mode !== 'text' && deck.some(card => artwork?.source(card.text))) {
   board.classList.add('mission-pairs-illustrated');
  }
  goal.textContent = 'Пары 0 / ' + count;
  for (const card of deck) {
   tile('?', b => {
    if (waiting || first?.b === b) return;
    const art = cfg.settings?.mode !== 'text' && picture(card.text, 'mission-pair-art');
    b.replaceChildren(...(art ? [art] : []), e('span', '', card.text));
    if (!first) { first = {b, card}; return; }
    const previous = first;
    first = null;
    if (previous.card.pair === card.pair) {
     previous.b.disabled = b.disabled = true;
     goal.textContent = 'Пары ' + (++found) + ' / ' + count;
     message.textContent = previous.card.text + ' · ' + card.text;
     if (found === count) win();
     else window.LogoFeedback?.answer(true);
    } else {
     waiting = true;
     miss('Запомни их места и попробуй ещё.');
     timer = setTimeout(() => {
      previous.b.textContent = b.textContent = '?';
      waiting = false;
     }, 950);
    }
   });
  }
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
   tile(wheel[values[i]], b => {
    values[i] = (values[i] + 1) % wheel.length;
    b.textContent = wheel[values[i]];
    b.setAttribute('aria-label', 'Диск ' + (i + 1) + ', ' + b.textContent);
    if (wheels.every((w, j) => w[values[j]] === letters[j])) win();
   }).classList.add('dial');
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
  mix.forEach(ch => tile(ch, b => {
   if (!selected) {
    selected = b;
    b.classList.add('chosen');
    return;
   }
   [selected.textContent, b.textContent] = [b.textContent, selected.textContent];
   selected.classList.remove('chosen');
   selected = null;
   if (board.textContent === answer) win();
  }));
  message.textContent = 'Коснись двух букв, чтобы обменять их.';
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
  choices.forEach((ch, index) => tile(ch, b => {
   if (steps.includes(index)) return;
   const last = steps.at(-1);
   if (ch !== letters[steps.length] || (last !== undefined && !neighbors(last, index, 4))) {
    miss('Иди к следующей букве по горизонтали или вертикали.');
    return;
   }
   steps.push(index);
   b.classList.add('chosen');
   message.textContent = steps.map(i => choices[i]).join(' · ');
   if (steps.length === letters.length) win();
  }));
  control('Отменить шаг', () => {
   if (steps.length) board.children[steps.pop()].classList.remove('chosen');
   message.textContent = steps.map(i => choices[i]).join(' · ');
  });
  return;
 }
 let missing = letters.map((ch, i) => i);
 if (type === 'holes') {
  const consonants = ['rain-window','hard-sign','double-ink'].includes(cfg.id);
  missing = missing.filter(i => /[АЕЁИОУЫЭЮЯ]/.test(letters[i]) !== consonants);
 }
 const slots = letters.map((ch, i) => missing.includes(i) ? '＿' : ch);
 const progressLine = e('div', 'mission-goal', slots.join(''));
 area.append(progressLine);
 let filled = 0;
 const choices = shuffle([...missing.map(i => letters[i]), ...shuffle(extra).slice(0, difficulty === 'hard' ? 3 : 1)]);
 if (type === 'reverse') goal.textContent = [...letters].reverse().join('');
 if (type === 'flash') {
  board.hidden = true;
  const hide = control('Запомнил', () => {
   goal.textContent = 'Вспомни слово';
   clue?.classList.add('mission-cue-concealed');
   hide.hidden = true;
   board.hidden = false;
  });
  if (cfg.settings?.hints !== false) control('Вспомнить', () => {
   goal.textContent = answer;
   clue?.classList.remove('mission-cue-concealed');
   board.hidden = true;
   hide.hidden = false;
  });
 }
 choices.forEach(ch => tile(ch, b => {
  const index = missing[filled];
  if (letters[index] !== ch) { miss('Попробуй другую букву.'); return; }
  b.disabled = true;
  slots[index] = ch;
  progressLine.textContent = slots.join('');
  message.textContent = '';
  if (++filled === missing.length) win();
 }));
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
 const directions = [[-5,'↑'],[-1,'←'],[1,'→'],[5,'↓']];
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
   if (!covered && walls.includes(i)) b.classList.add('obstacle');
   if (isClosed(i)) b.classList.add('closed');
   b.setAttribute('aria-label', 'Клетка ' + (i + 1) + ' ' + label);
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
 for (const [delta, arrow] of directions) control(arrow, () => command(delta));
 if (type === 'code') {
  control('Стереть', () => { queue.pop(); message.textContent = ''; draw(); });
  control('Пуск', () => {
   for (const delta of queue) if (!move(delta)) break;
   queue = [];
   draw();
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
