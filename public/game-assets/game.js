const cfg=JSON.parse(document.getElementById('game-data').textContent);
const $=id=>document.getElementById(id);
const guestDemo=typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='1';
if(guestDemo&&$('game-back'))$('game-back').href='/demo/';
if(typeof location!=='undefined') { const requested=new URLSearchParams(location.search).get('sound');if(cfg.sounds?.includes(requested))cfg.target=requested; }
const root=$('play');let round=0,solved=0,locked=false,timer=null,runId=0;
const artwork=typeof speechGameArt==='undefined'?null:speechGameArt;
const illustrated=!!artwork&&['sound-hunt','sound-train','phrase-builder'].includes(cfg.id);
const pictureMode=illustrated&&cfg.id!=='phrase-builder';
if(pictureMode)cfg.pictureWords=artwork.words;
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
const e=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const button=(cls,text,fn)=>{const b=e('button',cls,text);b.type='button';b.onclick=fn;return b;};
function picture(word,cls='object-art'){
 const src=artwork?.source(word);if(!src)return null;
 const img=e('img',cls);img.src=src;img.alt='';img.width=224;img.height=224;img.decoding='async';img.draggable=false;
 img.onerror=()=>{img.hidden=true;};return img;
}
function scene(q){
 if(!illustrated){
 if(!q.visual&&!q.cue&&!q.cueArt)return false;
 const stage=e('div','expanded-stage');
 const row=words=>{const r=e('div','visual-row');for(const word of words){const card=e('div','visual-card');const img=picture(word,'');if(img)card.append(img);else card.append(e('span','',word));r.append(card);}return r;};
 if(q.visual){stage.append(row(q.visual));if(q.visualAfter){stage.append(e('div','visual-cue-label','После изменения'),row(q.visualAfter));}}
 else {const img=picture(q.cueArt,'stage-art');if(img)stage.append(img);}
 if(q.cue)stage.append(e('div','stage-cue',q.cue));
 root.append(stage);return true;
 }
 const stage=e('div','scene scene-'+cfg.id);
 if(cfg.id==='sound-hunt'){
  stage.append(e('span','target-letter',cfg.target||'Р'));
 }else{
  const art=picture(q.cueArt,'scene-object');if(art)stage.append(art);
  const text=cfg.id==='sound-train'?q.speech:q.cue;
  if(text)stage.append(e('div','scene-word',text));
 }
 root.append(stage);return true;
}
function say(text){if(window.LogoFeedback?.canSpeak?.()===false)return;window.LogoFeedback?.duck();if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined')return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ru-RU';const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('ru'));if(voice)u.voice=voice;u.rate=.8;speechSynthesis.speak(u);}catch{}}
function listen(text){if(!text||!('speechSynthesis' in window))return;root.append(button('listen','🔊 Слушать',()=>say(text)));}
function progress(n,total){$('counter').textContent=n+' из '+total;$('bar').style.width=(n/total*100)+'%';}
function finish(total){locked=true;root.replaceChildren();progress(total,total);const box=e('div','finish');box.append(e('div','celebrate','🎉'),e('h2','','Молодец!'),e('p','','Ты выполнил все '+total+' заданий.'),button('restart','Играть ещё',start));const back=e('a','back','В каталог игр');back.href=guestDemo?'/demo/':'/';box.append(back);root.append(box);}
function feedback(message){$('feedback').textContent=message;}
function next(total){solved++;progress(solved,total);const b=button('next',solved===total?'Завершить':'Дальше',()=>{round++;if(round>=total)finish(total);else renderRound();});root.append(b);b.focus();}
let rounds=[];
function renderRound(){
 locked=false;const q=rounds[round];root.replaceChildren();progress(solved,rounds.length);
 root.append(e('h2','game-question',q.prompt||cfg.prompt));
 if(!scene(q)&&q.cue)root.append(e('div','cue'+(q.cue.length>6?' word':''),q.cue));
 if(q.speech)listen(q.speech);if(cfg.mode==='phrase'){phrase(q);return;}
 const answers=e('div','answers');const answerButtons=[];
 const mapped=q.options.map((o,i)=>({text:typeof o==='string'?o:o.text,icon:typeof o==='object'?o.icon:null,speakable:typeof o==='object',correct:i===q.correct}));
 // The train wagons represent physical left-to-right letter positions.
 const options=cfg.id==='sound-train'?mapped:shuffle(mapped);
 answers.setAttribute('data-count',String(options.length));if(options.some(o=>o.text.length>25))answers.classList.add('answers-text');
 if(cfg.id==='sound-train'&&illustrated)answers.classList.add('railway');
 for(const [index,o] of options.entries()){
  const b=button('answer','',()=>{if(locked)return;if(!o.correct){window.LogoFeedback?.answer(false);b.classList.remove('wrong');void b.offsetWidth;b.classList.add('wrong');feedback('Попробуй ещё раз!');return;}locked=true;window.LogoFeedback?.answer(true);b.classList.add('correct');for(const el of answerButtons)el.disabled=true;feedback(q.success||'Верно! Проговори слово вслух.');next(rounds.length);});
  const art=!q.hideOptionArt&&picture(o.text);if(art)b.append(art);else if(o.icon&&!illustrated&&!q.hideOptionArt)b.append(e('span','',o.icon));
  if(cfg.id==='sound-train'&&illustrated){const slots=e('span','wagon-slots');slots.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)slots.append(e('i',i===index?'slot active':'slot'));b.append(slots);}
  b.append(document.createTextNode(o.text));answerButtons.push(b);const group=e('div','answer-group');group.append(b);
  if(o.speakable&&'speechSynthesis' in window)group.append(button('option-listen','🔊 Слушать',()=>say(o.text)));answers.append(group);
 }
 root.append(answers,e('div','game-feedback',''));root.lastChild.id='feedback';root.lastChild.setAttribute('role','status');
}
function phrase(q){
 const tray=e('div','word-tray'),tokens=e('div','tokens');let selected=[];const words=shuffle(q.words.map((text,index)=>({text,index})));
 function token(item,fn){const b=button('token',item.text,fn);if(q.visual){const img=picture(item.text);if(img)b.append(img);}return b;}
 const repaint=()=>{tray.replaceChildren();for(const item of selected)tray.append(token(item,()=>{if(locked)return;selected=selected.filter(x=>x.index!==item.index);repaint();}));tokens.replaceChildren();for(const item of words){const b=token(item,()=>{if(locked)return;selected.push(item);repaint();if(selected.length!==q.words.length)return;if(selected.every((x,i)=>x.text===q.words[i])){locked=true;window.LogoFeedback?.answer(true);feedback('Отлично!');for(const n of [...tray.children,...tokens.children])n.disabled=true;next(rounds.length);}else{window.LogoFeedback?.answer(false);feedback('Попробуй изменить порядок.');}});b.disabled=locked||selected.some(x=>x.index===item.index);tokens.append(b);}};
 root.append(tray,tokens,e('div','game-feedback','Нажимай по порядку.'));root.lastChild.id='feedback';root.lastChild.setAttribute('role','status');repaint();
}
function memory(){root.replaceChildren();const items=shuffle(cfg.pairs.flatMap((p,index)=>[{...p,index},{...p,index}]));let first=null,pairs=0,busy=false;const generation=runId;root.append(e('h2','game-question','Найди две одинаковые карточки'));progress(0,cfg.pairs.length);const grid=e('div','memory-grid');const msg=e('div','game-feedback','Открой две карточки.');msg.setAttribute('role','status');root.append(grid,msg);function hide(b){b.replaceChildren(document.createTextNode('?'));b.classList.remove('revealed');b.setAttribute('aria-label','Закрытая карточка');}function reveal(b,p){b.replaceChildren(picture(p.word)||e('span','picture',p.icon),document.createTextNode(p.word));b.classList.add('revealed');b.setAttribute('aria-label',p.word);}items.forEach(p=>{const b=button('memory-card','?',()=>{if(busy||b.disabled||first?.b===b)return;reveal(b,p);if(!first){first={b,p};return;}const previous=first;first=null;if(previous.p.index===p.index){window.LogoFeedback?.answer(true);previous.b.disabled=b.disabled=true;previous.b.classList.add('matched');b.classList.add('matched');pairs++;progress(pairs,cfg.pairs.length);msg.textContent='Нашёл пару! Произнеси: '+p.word;if(pairs===cfg.pairs.length)root.append(button('next','Завершить',()=>finish(pairs)));}else{window.LogoFeedback?.answer(false);busy=true;msg.textContent='Эти карточки разные. Попробуй ещё.';timer=setTimeout(()=>{if(generation!==runId)return;hide(previous.b);hide(b);busy=false;},850);}});b.setAttribute('aria-label','Закрытая карточка');grid.append(b);});}
function start(){if(timer!==null)clearTimeout(timer);runId++;round=0;solved=0;locked=false;const generated=makeExercise(cfg);if(cfg.mode==='memory'){cfg.pairs=generated.pairs;memory();return;}rounds=shuffle(generated.rounds);renderRound();}
const panel=document.querySelector?.('.game-panel');panel?.setAttribute('data-age',cfg.age||'under10');const theme=artwork?.cover(cfg.id);if(panel&&theme&&!illustrated){const frame=e('figure','game-theme');const img=e('img','game-theme-art');img.src=theme;img.alt='';img.decoding='async';img.draggable=false;img.onerror=()=>{frame.hidden=true;};frame.append(img);panel.prepend(frame);}$('title').textContent=cfg.name;$('stars').textContent='★'.repeat(cfg.level);
const mode=$('word-mode');
if(pictureMode&&mode){
 mode.hidden=false;mode.onclick=()=>{if(cfg.pictureWords)delete cfg.pictureWords;else cfg.pictureWords=artwork.words;mode.textContent=cfg.pictureWords?'Картинки':'Все слова';mode.setAttribute('aria-pressed',String(!!cfg.pictureWords));start();};
}
start();
