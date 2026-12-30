/* Shared professional workspace and per-game settings. No private data is stored in browser history. */
(() => {
 const $=id=>document.getElementById(id);
 const make=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
 const btn=(text,action,cls='workspace-button')=>{const b=make('button',cls,text);b.type='button';b.onclick=action;return b;};
 const field=(label,control)=>{const x=make('label','workspace-field');x.append(make('span','',label),control);return x;};
 const select=(pairs,value)=>{const s=make('select');for(const [v,t] of pairs){const o=make('option','',t);o.value=v;s.append(o);}s.value=value;return s;};
 const input=(value,max,placeholder)=>{const i=make('input');i.value=value||'';i.maxLength=max;i.placeholder=placeholder;return i;};
 const defaults={sound:'',position:'any',difficulty:'normal',count:10,mode:'mixed',hints:true};
 const readyPlans=[...['Р','Л','С','Ш','З','Ж','Ч','Ц','Б','П','Д','Т','Г','К','Щ','Ф','В'].map(sound=>({title:'Автоматизация: '+sound,games:['harvest','fishing','sound-balloons'],settings:{...defaults,sound,mode:'picture'}})),...[
  ['Р — Л',['sound-compare','sound-train']],['С — Ш',['sound-pairs','sound-lab']],['З — Ж',['sound-pairs','sound-lab']],['Слоги',['syllable-garden','syllable-count','bridge']],['Буквы и чтение',['first-letter','last-letter','letter-workshop']],['Тематический словарь',['picture-match','word-category','word-market']],['Антонимы',['opposite-gates','meaning-detective']],['Синонимы',['synonym-search','meaning-detective']],['Предлоги',['preposition-room','story-doctor']],['Порядок слов',['phrase-builder','word-builder']],['Связная речь',['story-doctor','phrase-builder']],['Память и внимание',['picture-sequence','shape-match']],['Логическое мышление',['logic-chain','word-relation']]
 ].map(([title,games])=>({title,games,settings:{...defaults,sound:title==='З — Ж'?'З':title==='С — Ш'?'С':''}}))];
 const ageBands=[['3-5','3–5 лет'],['6-7','6–7 лет'],['8-10','8–9 лет'],['10plus','10+ лет']];
 const read=(key,fallback)=>{try{return JSON.parse(sessionStorage.getItem('logo:'+key))??fallback;}catch{return fallback;}};
 const write=(key,value)=>{try{sessionStorage.setItem('logo:'+key,JSON.stringify(value));}catch{}};
 const id=()=>crypto.randomUUID();
 const guest=()=>new URLSearchParams(location.search).get('demo')==='1';
 let state=null, catalog=[],loading=null;
 async function request(action,data={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{const r=await fetch('/api/workspace',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data,initData:window.Telegram?.WebApp?.initData||''}),signal:controller.signal});const j=await r.json();if(!r.ok||!j.ok)throw Error(r.status===403?'Для этой функции нужен соответствующий уровень подписки.':r.status===401?'Откройте приложение через Telegram.':'Не удалось сохранить данные. Повторите попытку.');return j;}finally{clearTimeout(timer);}
 }
 function settings(cfg){const s=read('settings:'+cfg.id,null);if(!s)return null;return {...defaults,...s,sound:cfg.sounds?.includes(s.sound)?s.sound:''};}
 function settingsForm(cfg,onApply,initial){
  const s={...defaults,...initial};const form=make('form','workspace-form');
  const sound=select([['','По умолчанию'],...(cfg.sounds||[]).map(x=>[x,x])],s.sound);
  const position=select([['any','Любая'],['start','В начале'],['middle','В середине'],['end','В конце']],s.position);
  const difficulty=select([['easy','Лёгкая'],['normal','Средняя'],['hard','Сложная']],s.difficulty);
  const authored=cfg.plays?.length||0;
  const shortCount=cfg.defaultCount||authored;
  const counts=shortCount&&shortCount<5?[shortCount,5,10,15,20,25,30]:[5,10,15,20,25,30];
  const count=select(counts.map(n=>[String(n),String(n)]),String(counts.includes(s.count)?s.count:counts[0]));
  const mode=select([['mixed','Смешанный'],['picture','Картинки'],['text','Слова']],s.mode);
  const hints=make('input');hints.type='checkbox';hints.checked=s.hints;
  const targetMode=!authored&&(cfg.id==='sound-hunt'||cfg.id==='sound-train'||cfg.mechanic?.startsWith('target-'));
  if(cfg.sounds?.length&&cfg.id!=='sound-compare')form.append(field(authored?'Звуковой материал':'Буква',sound));if(targetMode)form.append(field('Позиция буквы',position),field('Материал',mode));
  form.append(field('Сложность',difficulty));if(cfg.mode!=='memory')form.append(field('Число заданий',count));else form.append(make('p','workspace-muted','Количество пар зависит от сложности.'));
  form.append(field('Показывать подсказки',hints));const apply=make('button','workspace-button primary','Начать с настройками');apply.type='submit';form.append(apply);
  form.onsubmit=event=>{event.preventDefault();const result={sound:sound.value,position:targetMode?position.value:'any',difficulty:difficulty.value,count:Number(count.value),mode:targetMode?mode.value:'mixed',hints:hints.checked};onApply(result);};return form;
 }
 function attach(cfg,onApply){
  const panel=document.querySelector('.game-panel');if(!panel)return;
  const mount=$('game-round-settings');
  const details=make('details','game-settings');
  const summary=make('summary','',mount?'⚙':'Настройки упражнения');
  summary.setAttribute('aria-label','Настройки упражнения');
  summary.title='Настройки упражнения';
  details.append(summary,settingsForm(cfg,next=>{write('settings:'+cfg.id,next);onApply(next);details.open=false;},settings(cfg)||{sound:cfg.target||'',count:cfg.defaultCount||cfg.plays?.length||(cfg.mode==='mission'?5:10)}));
  if(new URLSearchParams(location.search).get('configure')==='1')details.open=true;
  if(mount)mount.append(details);
  else $('title')?.after(details);
 }
 function run(cfg,settings,action,runId,total=0,mistakes=0){if(guest()||!runId)return Promise.resolve(false);return request(action,{id:runId,gameId:cfg.id,pupilId:read('activePupil',null),settings:settings||{...defaults,count:cfg.defaultCount||cfg.plays?.length||(cfg.mode==='mission'?5:10)},total,mistakes}).then(()=>true).catch(()=>false);}
 function parse(value,fallback){try{return JSON.parse(value);}catch{return fallback;}}
 function launch(game,configure=false,custom){if(state&&game.access!=='free'&&game.level>state.tier){showStatus('Для этой игры нужен другой уровень.');return;}if(custom)write('settings:'+game.id,custom);const url='/games/'+encodeURIComponent(game.id)+'/index.html'+(configure?'?configure=1':'');if(!window.LogoGameHost?.open(url,game.name))location.href=url;}
 function showStatus(text){const n=$('workspace-status');if(n)n.textContent=text;}
 async function refresh(){if(loading)return loading;loading=request('list').then(s=>{state=s;if(read('activePupil',null)&&(s.tier<2||!s.pupils.some(p=>p.pupil_id===read('activePupil',null))))write('activePupil',null);render();return s;}).catch(err=>{showStatus(err.message);return null;}).finally(()=>loading=null);return loading;}
 async function mutate(action,data){try{await request(action,data);await refresh();showStatus('Изменения сохранены.');return true;}catch(err){showStatus(err.message);return false;}}
 function renderPlans(){const list=$('ready-plans');if(!list)return;list.replaceChildren();if(state.tier<2){list.append(make('p','workspace-muted','Готовые планы доступны с уровня «Развитие».'));return;}for(const plan of readyPlans){const box=make('div','workspace-item');box.append(make('strong','',plan.title));for(const key of plan.games){const g=catalog.find(g=>g.id===key);if(!g)continue;const b=btn(g.name,()=>launch(g,true,plan.settings));b.disabled=g.access!=='free'&&g.level>state.tier;box.append(b);}list.append(box);}}
 function pupilEditor(p){if(state?.tier<2)return;const box=$('pupil-editor');box.replaceChildren();const form=make('form','workspace-form');const alias=input(p?.alias,40,'Например, Ученик 1');alias.required=true;const age=select(ageBands,p?.age_band||'6-7'),goal=input(p?.goal,100,'Например, различение Р и Л');form.append(field('Псевдоним',alias),field('Возрастная группа',age),field('Цель занятия (без ФИО и диагнозов)',goal));const save=make('button','workspace-button primary','Сохранить');save.type='submit';form.append(save,btn('Отмена',()=>box.replaceChildren()));form.onsubmit=async e=>{e.preventDefault();if(await mutate('savePupil',{id:p?.pupil_id||id(),alias:alias.value,ageBand:age.value,goal:goal.value}))box.replaceChildren();};box.append(form);}
 function collectionEditor(custom=false){const box=$('collection-editor');box.replaceChildren();const form=make('form','workspace-form');const title=input('',60,custom?'Название шаблона':'Название подборки');title.required=true;form.append(field('Название',title));const checks=[];for(const g of catalog.filter(g=>g.access==='free'||state.tier>=g.level)){const c=make('input');c.type='checkbox';checks.push([g.id,c]);form.append(field(g.name,c));}const save=make('button','workspace-button primary','Сохранить');save.type='submit';form.append(save,btn('Отмена',()=>box.replaceChildren()));let customSettings=defaults;if(custom){const controls=settingsForm({id:'custom',sounds:['Р','Л','С','Ш','З','Ж','Ч','Ц','Б','П','Д','Т','Г','К','Щ'],mechanic:'target-collect'},v=>{customSettings=v;showStatus('Параметры шаблона выбраны.');},defaults);box.append(controls);}form.onsubmit=async e=>{e.preventDefault();const gameIds=checks.filter(([,c])=>c.checked).map(([v])=>v).slice(0,20);if(!gameIds.length){showStatus('Выберите хотя бы одну игру.');return;}if(await mutate('saveCollection',{id:id(),title:title.value,gameIds,settings:customSettings,custom}))box.replaceChildren();};box.append(form);}
 function download(){const completed=state.history.filter(r=>r.finished_at);const safe=v=>'"'+String(v??'').replace(/^[=+\-@]/,"'$&").replaceAll('"','""')+'"';const rows=[['Дата','Игра','Ученик','Заданий выполнено','Ошибочных попыток','Отметка специалиста'],...completed.map(r=>[new Date(r.finished_at*1000).toLocaleDateString('ru-RU'),catalog.find(g=>g.id===r.game_id)?.name||r.game_id,state.pupils.find(p=>p.pupil_id===r.pupil_id)?.alias||'',r.total,r.mistakes,r.manual_status])];const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=make('a');a.href=url;a.download='logoclub-lessons.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 function render(){if(!state||!$('workspace'))return;const p=$('pupil-list'),history=$('lesson-history'),fav=$('favorite-list'),recent=$('recent-list'),collections=$('collection-list');for(const n of [p,history,fav,recent,collections])n.replaceChildren();
  const chosen=read('activePupil',null);$('active-pupil').textContent=state.pupils.find(x=>x.pupil_id===chosen)?.alias||'Без ученика';$('clear-pupil').hidden=!chosen;
  $('add-pupil').hidden=state.tier<2;$('add-collection').hidden=state.tier<2;$('add-template').hidden=state.tier<3;$('export-lessons').hidden=state.tier<3;$('workspace-stats').hidden=state.tier<3;
  for(const x of state.pupils){const card=make('div','workspace-item');const title=make('div');title.append(make('strong','',x.alias),make('p','workspace-muted',`${ageBands.find(([v])=>v===x.age_band)?.[1]||''} · ${x.goal||'Цель не указана'}`));card.append(title,btn(chosen===x.pupil_id?'Выбран':'Выбрать',()=>{if(state.tier<2)return;write('activePupil',x.pupil_id);render();}),btn('Изменить',()=>pupilEditor(x)),btn('Удалить',()=>{if(confirm('Удалить карточку ученика? История останется без привязки к ученику.'))mutate('deletePupil',{id:x.pupil_id});}));p.append(card);}
  if(!state.pupils.length)p.append(make('p','workspace-muted',state.tier>=2?'Добавьте ученика по псевдониму.':'Карточки учеников доступны с уровня «Развитие».'));
  const renderGame=(list,ids)=>{for(const key of ids){const g=catalog.find(g=>g.id===key);if(!g)continue;const item=make('div','workspace-item');item.append(make('strong','',g.name),btn('Играть',()=>launch(g)),btn('Настроить',()=>launch(g,true)));list.append(item);}};
  renderGame(fav,state.favorites);renderGame(recent,[...new Set(state.history.map(r=>r.game_id))].slice(0,5));if(!fav.children.length)fav.append(make('p','workspace-muted','Добавляйте игры в избранное из каталога.'));if(!recent.children.length)recent.append(make('p','workspace-muted','Здесь появятся запущенные игры.'));
  for(const r of state.history.filter(r=>r.finished_at)){const item=make('div','workspace-item');const g=catalog.find(g=>g.id===r.game_id);const pupil=state.pupils.find(x=>x.pupil_id===r.pupil_id);const text=make('div');text.append(make('strong','',g?.name||r.game_id),make('p','workspace-muted',`${new Date(r.finished_at*1000).toLocaleDateString('ru-RU')} · ${pupil?.alias||'Без ученика'} · ${r.total} заданий · ошибок: ${r.mistakes}`));item.append(text);if(state.tier>=2){const s=select([['','Без отметки'],['самостоятельно','Самостоятельно'],['с подсказкой','С подсказкой'],['повторить','Повторить']],r.manual_status);s.setAttribute('aria-label','Отметка специалиста');s.onchange=()=>mutate('manual',{id:r.run_id,status:s.value});item.append(s);}item.append(btn('Удалить',()=>{if(confirm('Удалить запись занятия?'))mutate('deleteResult',{id:r.run_id});}));history.append(item);}
  if(!history.children.length)history.append(make('p','workspace-muted','Завершённые занятия будут сохранены здесь.'));
  for(const c of state.collections){const item=make('div','workspace-item');item.append(make('strong','',c.title));for(const key of parse(c.game_ids,[])){const g=catalog.find(g=>g.id===key);if(g)item.append(btn(g.name,()=>launch(g,true,parse(c.settings,defaults))));}item.append(btn('Удалить',()=>{if(confirm('Удалить подборку?'))mutate('deleteCollection',{id:c.collection_id});}));collections.append(item);}
  if(!collections.children.length)collections.append(make('p','workspace-muted','Создавайте подборки игр для занятий на уровне «Развитие».'));
  renderPlans();const done=state.history.filter(r=>r.finished_at);$('workspace-stats').textContent=`Последние занятия: ${done.length}; заданий: ${done.reduce((n,r)=>n+r.total,0)}; ошибочных попыток: ${done.reduce((n,r)=>n+r.mistakes,0)}. Это результаты игры, не оценка речи.`;
 }
 function init(games){catalog=games;if(!$('workspace'))return;$('workspace').hidden=false;$('add-pupil').onclick=()=>pupilEditor(null);$('clear-pupil').onclick=()=>{write('activePupil',null);render();};$('add-collection').onclick=()=>collectionEditor();$('add-template').onclick=()=>collectionEditor(true);$('export-lessons').onclick=download;$('workspace-reload').onclick=refresh;return refresh();}
 window.LogoWorkspace={init,settings,attach,run,newRun:id,launch,favorite:(gameId,enabled)=>mutate('favorite',{gameId,enabled}),isFavorite:gameId=>state?.favorites.includes(gameId)||false,getTier:()=>state?.tier||0};
})();
