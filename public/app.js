let tg=null;
function syncTelegram(){tg=window.LogoViewport?.sync()??window.Telegram?.WebApp;return tg;}
syncTelegram();
const $=id=>document.getElementById(id);
const local=['127.0.0.1','localhost'].includes(location.hostname);
let authState='loading';
let games=[],plans=[],tier=0,ready=false,busy=false,paymentsEnabled=false,authPromise=null,filter='Все',ageFilter='all',directionFilter='all',tierFilter='all',preview=false,demoFullAccess=false,isAdmin=false;const pendingLikes=new Set();
const pageSize = 12;
const views = ['catalog','workspace','profile','parents'];
let page = 1;
let view = 'catalog';
let workspacePromise, workspaceCatalog, artPromise;
const catalogStateKey = 'logo-catalog-v1';
let familyFilter='all', familyCatalog;
function restoreCatalogState() {
 try {
  const saved=JSON.parse(window.sessionStorage.getItem(catalogStateKey));
  if (!saved) return;
  if (Number.isSafeInteger(saved.page)&&saved.page>0) page=saved.page;
  filter=saved.filter||filter;
  ageFilter=saved.ageFilter||ageFilter;
  directionFilter=saved.directionFilter||directionFilter;
  tierFilter=saved.tierFilter||tierFilter;
  familyFilter=saved.familyFilter||'all';
  $('search').value=saved.search||'';
  const filters=document.querySelector?.('.catalog-filters');
  if (filters) filters.open=saved.filtersOpen===true;
  for (const id of ['sort','access-filter']) {
   const select=$(id);
   if (select&&Array.from(select.options).some(option=>option.value===saved[id])) select.value=saved[id];
  }
 } catch {}
}
function saveCatalogState() {
 try {
  window.sessionStorage.setItem(catalogStateKey,JSON.stringify({
   page,filter,ageFilter,directionFilter,tierFilter,familyFilter,search:$('search').value,
   sort:$('sort').value,'access-filter':$('access-filter')?.value,
   filtersOpen:document.querySelector?.('.catalog-filters')?.open
  }));
 } catch {}
}
restoreCatalogState();
const canPlay = g => g.access === 'free' || demoFullAccess || isAdmin || tier >= g.level;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function secondaryFilters(id,items,current,set){const target=$(id);if(!target)return;if(!target.children.length){for(const [value,name] of items){const b=el('button','filter',name);b.type='button';b.onclick=()=>{set(value);resetCatalogPage();};target.append(b);}}items.forEach(([value],i)=>target.children[i].setAttribute('aria-pressed',String(value===current)));}
function renderFilters(){secondaryFilters('age-filters',[['all','Все возрасты'],['under10','До 10 лет'],['3-5','3–5 лет'],['6-7','6–7 лет'],['8-10','8–9 лет'],['10plus','10+ лет']],ageFilter,v=>ageFilter=v);secondaryFilters('direction-filters',[['all','Все направления'],['sounds','Звукопроизношение'],['contrast','Дифференциация'],['hearing','Слуховое внимание'],['phonemic','Фонематическое восприятие'],['lexicon','Лексика'],['grammar','Грамматика'],['speech','Связная речь'],['reading','Чтение и письмо'],['cognition','Память и мышление']],directionFilter,v=>directionFilter=v);secondaryFilters('tier-filters',[['all','Все уровни'],['1','★'],['2','★★'],['3','★★★']],tierFilter,v=>tierFilter=v); $('filters').replaceChildren();for(const sound of ['Все','Р','Л','С','Ш','З','Ж','Ч','Ц','Б','П','Д','Т','Г','К','Щ','Ф','В','Лексика']){const b=el('button','filter',sound);b.type='button';b.setAttribute('aria-pressed',String(filter===sound));b.onclick=()=>{filter=sound;resetCatalogPage();};$('filters').append(b);} }
function card(game) {
 const card=el('article','game');
 card.dataset.level=String(game.level);
 card.dataset.gameId=game.id;
 const art=el('div','game-art');
 const icon=el('span','art-object',game.icon);
 icon.setAttribute('aria-hidden','true');
 art.append(el('span','sound-art',game.sounds.join('')),icon,
  el('span','access-tag',game.access==='free'?'Бесплатно':'Уровень '+game.level));
 const cover=typeof speechGameArt==='undefined' ? null :
  speechGameArt.cover(game.id)||speechGameArt.source(game.cover);
 if (cover) {
  const image=el('img','catalog-cover');
  image.alt='';
  image.loading='lazy';
  image.decoding='async';
  image.width=600;
  image.height=200;
  image.onerror=()=>image.remove();
  image.src=cover;
  art.append(image);
 }
 const open=canPlay(game);
 const path='/games/'+encodeURIComponent(game.id)+'/index.html';
 const play=el('button',open?'':'locked',open?'Играть':'Нужен уровень '+game.level);
 play.type='button';
 play.disabled=!ready||busy||!game.enabled;
 play.onclick=async()=>{
  if (!open) { openView('parents'); return; }
  try {
   await auth();
   const current=games.find(item=>item.id===game.id);
   if (current?.enabled&&canPlay(current)) {
    const url=path+(current.sounds.includes(filter)?'?sound='+encodeURIComponent(filter):'');
    if(!window.LogoGameHost?.open(url,current.name))location.href=url;
   } else openView('parents');
  } catch (error) {
   $('notice').textContent=error.message;
  }
 };
 const like=el('button','like-button',(game.liked?'♥':'♡')+' '+(game.likes||0));
 like.type='button';
 like.setAttribute('aria-label',(game.liked?'Убрать лайк: ':'Поставить лайк: ')+game.name);
 like.setAttribute('aria-pressed',String(!!game.liked));
 like.disabled=!ready||pendingLikes.has(game.id);
 like.onclick=()=>setLike(game.id,!game.liked);
 const level=el('div','level-tag','★'.repeat(game.level));
 level.setAttribute('aria-label','Уровень '+game.level);
 card.append(art,level,el('span','age-tag',game.age==='10plus'?'10+ лет':'До 10 лет'),
  el('h3','',game.name),el('p','',game.description),play,like);
 if (open&&game.enabled) {
  const settings=el('a','workspace-button game-settings-link','Настроить');
  settings.href=path+'?configure=1';
  card.append(settings);
  if (tier>=1||isAdmin||demoFullAccess) {
   const favorite=el('button','workspace-button',window.LogoWorkspace?.isFavorite(game.id)?'★ В избранном':'☆ В избранное');
   favorite.type='button';
   favorite.onclick=async()=>{
    favorite.disabled=true;
    try {
     if (!await ensureWorkspace()) throw Error('Кабинет временно недоступен.');
     const workspace=window.LogoWorkspace;
     if (!await workspace.favorite(game.id,!workspace.isFavorite(game.id))) {
      throw Error('Не удалось обновить избранное.');
     }
     renderCatalog();
    } catch (error) {
     $('notice').textContent=error.message;
    } finally { favorite.disabled=false; }
   };
   card.append(favorite);
  }
 }
 return card;
}


function loadScript(path) {
 return new Promise((resolve,reject) => {
  const script=el('script');
  script.src=path;
  script.onload=resolve;
  script.onerror=()=>{script.remove();reject(Error('Не удалось загрузить раздел.'));};
  document.head.append(script);
 });
}

function ensureWorkspace() {
 if (!ready) return Promise.resolve(null);
 if (workspaceCatalog === games) return workspacePromise;
 workspaceCatalog = games;
 $('workspace-load').textContent='Загружаем занятия…';
 $('workspace-retry').hidden=true;
 workspacePromise=(window.LogoWorkspace ? Promise.resolve() : loadScript('/game-assets/workspace.js?v=play186a'))
  .then(()=>window.LogoWorkspace.init(games))
  .then(result=>{
   $('workspace-load').textContent=result ? '' : 'Не удалось загрузить занятия.';
   $('workspace-retry').hidden=!!result;
   if(view==='catalog')renderCatalog();
   return result;
  })
  .catch(error=>{
   $('workspace-load').textContent=error.message;
   $('workspace-retry').hidden=false;
   workspaceCatalog=null;
   return null;
  });
 return workspacePromise;
}

function renderView() {
 for (const name of views) {
  const panel=$('view-'+name);
  if (!panel) continue;
  panel.hidden=name!==view;
  if (name===view) $('nav-'+name).setAttribute('aria-current','page');
  else $('nav-'+name).removeAttribute('aria-current');
 }
 if (view==='catalog') {
  if (!artPromise && typeof speechGameArt==='undefined' && document.head) {
   artPromise=loadScript('/game-assets/art.js?v=play186a').then(()=>{
    if (ready) renderCatalog();
   }).catch(()=>{artPromise=null;});
  }
  renderCatalog();
 }
 if (view==='parents') renderPlans();
 if (view==='workspace' && $('workspace-load')) {
  if (ready) ensureWorkspace();
  else $('workspace-load').textContent=authState==='error'?'Войдите через Telegram, чтобы открыть кабинет.':'Проверяем аккаунт…';
 }
 if ($('profile-feedback')) $('profile-feedback').hidden=!ready||!window.LogoFeedback;
}

function openView(name) {
 if (location.hash !== '#'+name) location.hash='#'+name;
 view=name;
 renderView();
}

function syncView(focus=false) {
 const hash=location.hash?.slice(1);
 view=views.includes(hash) ? hash : 'catalog';
 renderView();
 if (focus) {
  window.scrollTo(0,0);
  $('heading-'+view)?.focus({preventScroll:true});
 }
}

function resetCatalogPage() {
 page=1;
 renderCatalog();
}

function renderCatalog() {
 if (view!=='catalog') return;
 renderFilters();
 const familySelect=$('family-filter');
 if(familySelect&&familyCatalog!==games){
  familyCatalog=games;
  const families=new Map(games.filter(game=>game.family&&game.familyName).map(game=>[game.family,game.familyName]));
  const option=(value,label)=>{const item=el('option','',label);item.value=value;return item;};
  familySelect.replaceChildren(option('all','Все механики'),...[...families].sort((a,b)=>a[1].localeCompare(b[1],'ru')).map(([id,name])=>option(id,name)));
  if(ready&&!families.has(familyFilter))familyFilter='all';
  familySelect.value=familyFilter;
 }
 const query=$('search').value.trim().toLocaleLowerCase('ru');
 const access=$('access-filter')?.value || 'all';
 const list=games.filter(g=>
  (access==='all'||(access==='available'?canPlay(g):g.access===access)) &&
  (ageFilter==='all'||g.age===ageFilter||g.ageBands?.includes(ageFilter)) &&
  (directionFilter==='all'||g.direction===directionFilter) &&
  (tierFilter==='all'||String(g.level)===tierFilter) &&
  (familyFilter==='all'||g.family===familyFilter) &&
  (filter==='Все'||(filter==='Лексика'&&!g.sounds.length)||g.sounds.includes(filter)) &&
  (!query||[g.name,g.description,g.familyName,...g.sounds].join(' ').toLocaleLowerCase('ru').includes(query))
 );
 if($('sort').value==='popular')list.sort((a,b)=>(b.likes||0)-(a.likes||0));
 else list.sort((a,b)=>Number(b.access==='free')-Number(a.access==='free'));
 const maxPage=Math.max(1,Math.ceil(list.length/pageSize));
 if (ready) {
  page=Math.min(page,maxPage);
  saveCatalogState();
 }
 const start=(page-1)*pageSize;
 $('count').textContent=ready?(list.length ? (start+1)+'–'+Math.min(start+pageSize,list.length)+' из '+list.length : 'Ничего не найдено'):'';
 const active=[ageFilter,directionFilter,tierFilter,familyFilter].filter(v=>v!=='all').length+Number(filter!=='Все');
 if ($('filter-count')) $('filter-count').textContent=active ? '('+active+')' : '';
 const shown=list.slice(start,start+pageSize);
 const grid=$('game-results');
 grid.replaceChildren(...shown.map(card));
 if (!shown.length) grid.append(el('div','empty',
  ready?'Попробуйте другой запрос или сбросьте фильтры.':
  authState==='error'?'Каталог недоступен. Повторите вход или откройте бесплатные игры.':'Загружаем игры…'
 ));
 renderPagination(maxPage);
}

function renderPagination(maxPage) {
 const nav=$('pagination');
 if (!nav) return;
 nav.hidden=maxPage<=1;
 nav.replaceChildren();
 if (nav.hidden) return;
 const go=(label,target,disabled)=>{
  const button=el('button','workspace-button',label);
  button.type='button';
  button.disabled=disabled;
  button.onclick=()=>{
   page=target;
   renderCatalog();
   $('count').focus();
   $('count').scrollIntoView({block:'start'});
  };
  return button;
 };
 nav.append(go('← Назад',page-1,page===1),el('span','','Страница '+page+' из '+maxPage),
  go('Дальше →',page+1,page===maxPage));
}

const planFeatures=[
 ['Расширенный каталог упражнений первого уровня','Сохранение игр в избранное'],
 ['Всё из тарифа «Старт»','Профили учеников и отметки по занятиям','Свои подборки и 30 готовых планов'],
 ['Всё из тарифа «Развитие»','Игры с маршрутами и многоходовыми задачами','Шаблоны настроек и выгрузка отчётов в CSV']
];

function renderPlans() {
 $('plans').replaceChildren();
 for(const p of plans){
  const a=el('article','plan');
  a.dataset.level=p.tier;
  const title=el('h2','',p.title);
  const price=el('p','price',p.price+' Stars / 30 дней');
  const included=games.filter(g=>g.enabled&&(g.access==='free'||g.level<=p.tier)).length;
  const extra=games.filter(g=>g.enabled&&g.access==='premium'&&g.level===p.tier).length;
  const summary=el('p','plan-count',included+' игр всего · +'+extra+' на этом уровне');
  const list=el('ul','plan-features');
  for(const feature of planFeatures[p.tier-1]||[])list.append(el('li','',feature));
  const b=el('button','',isAdmin?'Полный доступ':tier===p.tier?'Ваш уровень':tier>0?'После окончания подписки':paymentsEnabled?'Оформить на 30 дней':'Оплата пока выключена');
  b.type='button';
  b.disabled=!ready||busy||isAdmin||tier>0||!paymentsEnabled;
  b.onclick=()=>buy(p.tier);
  a.append(title,price,summary,b,list);
  $('plans').append(a);
 }
}

function render(){
 renderView();
 if(preview){$('preview').hidden=false;$('preview-levels').replaceChildren();for(let i=0;i<4;i++){const b=el('button','filter',i===0?'Без подписки':'★'+i);b.setAttribute('aria-pressed',String(tier===i));b.onclick=async()=>{await fetch('/__preview/tier',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tier:i})});await auth();};$('preview-levels').append(b);}}
}
async function api(path,extra={}){const controller=path==='auth'&&typeof AbortController==='function'?new AbortController():null;let timeout=null;const request=async()=>{const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:tg?.initData||'',...extra}),credentials:'same-origin',...(controller?{signal:controller.signal}:{})});const data=await r.json().catch(()=>({}));if(!r.ok){const messages={ACTIVE_SUBSCRIPTION:'Сначала дождитесь окончания текущей подписки.',ORDER_PENDING:'Уже создан счёт. Повторите попытку через 15 минут.',PAYMENTS_DISABLED:'Оплата пока не подключена.'};const e=Error(messages[data.error]||(r.status===401?'Откройте приложение через Telegram-бота.':'Сервер временно недоступен ('+r.status+').'));e.status=r.status;throw e;}return data;};if(path!=='auth')return request();try{return await Promise.race([request(),new Promise((_,reject)=>{timeout=setTimeout(()=>{const e=Error('Auth timeout');e.name='AbortError';reject(e);if(controller)controller.abort();},6000);})]);}finally{if(timeout!==null)clearTimeout(timeout);}}
async function performAuth(){ready=false;authState='loading';$('retry').hidden=true;$('status').textContent='Проверяем аккаунт…';render();try{if(!local){$('status').textContent='Подключаем Telegram…';for(let i=0;i<12&&!syncTelegram()?.initData;i++)await wait(400);if(!syncTelegram()?.initData)throw Error('Откройте каталог через Telegram-бота. Если вы уже в Telegram, закройте и откройте приложение снова.');$('status').textContent='Проверяем аккаунт…';}let s;for(let i=0;i<3;i++){try{s=await api('auth');break;}catch(e){if(i===2||!(e.status>=500||e instanceof TypeError||e.name==='AbortError'))throw e;await wait(500*(i+1));}}if(!s?.ok||!Array.isArray(s.games)||!Array.isArray(s.plans))throw Error('Каталог недоступен.');games=s.games;plans=s.plans;tier=s.tier||0;isAdmin=s.isAdmin===true;preview=local&&s.preview===true;demoFullAccess=s.demoFullAccess===true;paymentsEnabled=s.paymentsEnabled===true&&!preview&&!demoFullAccess;ready=true;authState='ready';$('profile').hidden=false;const profile=s.profile||{};const name=[profile.firstName,profile.lastName].filter(Boolean).join(' ')||'Специалист';$('account-name').textContent=name;$('account-avatar').textContent=Array.from(name.trim()).slice(0,1).join('').toUpperCase()||'Л';$('account-handle').textContent=profile.username?'@'+profile.username:'';$('account-id').textContent=s.ownTelegramId?'Telegram ID: '+s.ownTelegramId:'Локальный тест';$('account-role').textContent=isAdmin?'Администратор':'Специалист';const plan=plans.find(p=>p.tier===tier);$('account-subscription').textContent=tier>0&&plan?plan.title+' '+('★'.repeat(tier))+' · активна':'Нет активной подписки';$('account-expiry').textContent=tier>0&&s.expiresAt?'До '+new Date(s.expiresAt*1000).toLocaleDateString('ru-RU'):isAdmin?'Полный доступ администратора':demoFullAccess?'Временный тестовый доступ':'Бесплатный тариф';$('account-access').textContent=games.filter(g=>g.enabled&&(g.access==='free'||isAdmin||demoFullAccess||tier>=g.level)).length+' из '+games.filter(g=>g.enabled).length;$('admin-panel').hidden=!isAdmin;$('status').textContent=isAdmin?'Администратор: полный доступ':demoFullAccess?'Тестовый доступ: все игры открыты':tier?'Уровень '+tier+' · доступ до '+new Date(s.expiresAt*1000).toLocaleDateString('ru-RU'):'Бесплатный доступ · 6 игр';render();return tier;}catch(e){ready=false;authState='error';games=[];plans=[];tier=0;if($('workspace'))$('workspace').hidden=true;isAdmin=false;demoFullAccess=false;paymentsEnabled=false;$('profile').hidden=true;$('admin-panel').hidden=true;$('retry').hidden=false;$('status').textContent=e instanceof TypeError||e.name==='AbortError'?'Нет связи с сервером. Повторите вход.':e.message;render();throw e;}}
function auth(){if(!authPromise)authPromise=performAuth().finally(()=>{authPromise=null});return authPromise;}
async function buy(level){if(busy||!ready||isAdmin||tier>0||!paymentsEnabled)return;busy=true;render();try{const {invoiceUrl}=await api('subscribe',{tier:level});tg.openInvoice(invoiceUrl,async status=>{try{if(status==='paid'||status==='pending'){ $('notice').textContent='Проверяем платёж…';for(let i=0;i<15;i++){if(await auth()>=level)break;await wait(2000);}$('notice').textContent=tier>=level?'Уровень открыт!':'Платёж ещё обрабатывается. Повторите вход позже.';}else $('notice').textContent=status==='failed'?'Оплата не прошла.':'Оплата закрыта.';}catch(e){$('notice').textContent=e.message;}finally{busy=false;render();}});}catch(e){$('notice').textContent=e.message;busy=false;render();}}
async function setLike(gameId,liked){if(!ready||pendingLikes.has(gameId))return;pendingLikes.add(gameId);render();try{const result=await api('likes',{gameId,liked});const g=games.find(x=>x.id===gameId);if(g&&result.ok){g.likes=result.likes;g.liked=result.liked;}}catch(e){$('notice').textContent='Не удалось сохранить лайк. Попробуйте ещё раз.';}finally{pendingLikes.delete(gameId);render();}}
$('admin-refresh').onclick=async()=>{if(!isAdmin)return;$('admin-stats').textContent='Загружаем…';try{const s=await api('admin');$('admin-stats').textContent='Пользователи: '+s.users+' · Игры: '+s.games+' · Лайки: '+s.likes;}catch{$('admin-stats').textContent='Не удалось загрузить статистику.';}};
$('sort').addEventListener('change',resetCatalogPage);
$('search').addEventListener('input',resetCatalogPage);
$('access-filter')?.addEventListener('change',resetCatalogPage);
$('family-filter')?.addEventListener('change',event=>{
 familyFilter=event.currentTarget.value;
 resetCatalogPage();
});
document.querySelector?.('.catalog-filters')?.addEventListener('toggle',()=>{
 if (ready) saveCatalogState();
});
$('reset-filters')?.addEventListener('click',()=>{
 filter='Все';
 familyFilter='all';
 if($('family-filter'))$('family-filter').value='all';
 ageFilter=directionFilter=tierFilter='all';
 $('access-filter').value='all';
 $('search').value='';
 resetCatalogPage();
});
$('workspace-retry')?.addEventListener('click',()=>{
 workspaceCatalog=null;
 ensureWorkspace();
});
$('retry').onclick=()=>auth().catch(()=>{});
window.addEventListener?.('hashchange',()=>syncView(true));
if(window.LogoGameHost)window.LogoGameHost.onReturn=()=>{if(view!=='catalog')openView('catalog');};
syncView();
window.logoClubStarted=true;
auth().catch(()=>{});
setInterval(()=>{if(ready&&!busy)auth().catch(()=>{});},300000);
