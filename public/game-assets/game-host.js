// Keep the app document alive while a same-origin game is open.
(() => {
 const dialog=document.createElement('dialog');
 if(typeof dialog.showModal!=='function')return;
 dialog.className='game-host';
 dialog.setAttribute('aria-label','Игра');
 let current, closing=false, returnToCatalog=false, watchedViewport;
 const insets=['top','right','bottom','left'].flatMap(side=>[
  '--tg-safe-area-inset-'+side,'--tg-content-safe-area-inset-'+side
 ]);
 function safeArea(){
  const child=current?.document;
  if(!child)return;
  const style=getComputedStyle(document.documentElement);
  for(const name of insets)child.documentElement.style.setProperty(name,style.getPropertyValue(name));
 }
 function finish(){
  if(!current)return;
  window.LogoFeedback?.disconnect(current.document);
  const opener=current.opener;
  current=null;
  dialog.close();
  dialog.replaceChildren();
  const focus=opener?.isConnected&&opener!==document.body?opener:document.getElementById('heading-catalog');
  focus?.focus({preventScroll:true});
 }
 function close(catalog=false){
  if(!current)return;
  closing=true;
  returnToCatalog=catalog;
  finish();
  history.back();
 }
 function join(caller){
  if(!current||current.frame.contentWindow!==caller)return false;
  const child=caller.document;
  if(current.document===child)return true;
  window.LogoFeedback?.disconnect(current.document);
  current.document=child;
  child.addEventListener('click',event=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   if(!event.target.closest?.('[data-game-return],#game-back'))return;
   event.preventDefault();
   close(true);
  });
  child.addEventListener('keydown',event=>{
   if(event.key!=='Escape'||event.defaultPrevented)return;
   event.preventDefault();
   close();
  });
  safeArea();
  const viewport=window.Telegram?.WebApp;
  if(viewport&&viewport!==watchedViewport){
   watchedViewport=viewport;
   viewport.onEvent?.('safeAreaChanged',safeArea);
   viewport.onEvent?.('contentSafeAreaChanged',safeArea);
  }
  return true;
 }
 function show(game){
  finish();
  const frame=document.createElement('iframe');
  frame.title=game.title;
  frame.allow='autoplay';
  frame.hidden=true;
  const waiting=document.createElement('div');
  waiting.className='game-host-status';
  const message=document.createElement('p');
  message.setAttribute('role','status');
  message.textContent='Загружаем игру…';
  const back=document.createElement('button');
  back.type='button';
  back.textContent='← Назад';
  back.onclick=()=>close(true);
  waiting.append(back,message);
  current={frame,opener:document.activeElement};
  frame.addEventListener('load',()=>{
   if(current?.frame!==frame)return;
   if(!frame.contentDocument?.getElementById('game-back')){
    message.textContent='Не удалось открыть игру. Вернись в каталог и попробуй ещё раз.';
    return;
   }
   join(frame.contentWindow);
   window.LogoFeedback?.connect(frame.contentDocument);
   waiting.hidden=true;
   frame.hidden=false;
   frame.contentDocument.getElementById('game-back').focus({preventScroll:true});
  });
  dialog.setAttribute('aria-label',game.title);
  frame.src=game.path;
  dialog.replaceChildren(waiting,frame);
  if(!dialog.isConnected)document.body.append(dialog);
  dialog.showModal();
 }
 function safeGame(path,title){
  let url;
  try{url=new URL(path,location.href);}catch{return null;}
  if(url.origin!==location.origin||!/^\/games\/[a-z0-9-]+\/index\.html$/.test(url.pathname))return null;
  return {path:url.pathname+url.search,title:title||'Игра'};
 }
 const host={
  open(path,title){
   const game=safeGame(path,title);
   if(!game)return false;
   if(current||closing)return true;
   history.pushState({...history.state,logoGame:game},'',location.href);
   show(game);
   return true;
  },
  join,
  feedbackFor(caller){
   return current?.frame.contentWindow===caller?window.LogoFeedback:null;
  }
 };
 window.LogoGameHost=host;
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest?.('a.demo-play,a.game-settings-link');
  if(link&&host.open(link.href,link.closest('.game')?.querySelector('h3')?.textContent))event.preventDefault();
 });
 dialog.addEventListener('cancel',event=>{
  event.preventDefault();
  close();
 });
 window.addEventListener('resize',safeArea);
 window.addEventListener('popstate',event=>{
  closing=false;
  const game=event.state?.logoGame;
  if(game){
   const checked=safeGame(game.path,game.title);
   if(checked)show(checked);
  }else{
   finish();
   if(returnToCatalog)host.onReturn?.();
   returnToCatalog=false;
  }
 });
})();
