(() => {
 const back=document.getElementById('game-back');
 if (back) {
  const guest=new URLSearchParams(location.search).get('demo')==='1';
  back.href=guest?'/demo/':'/#catalog';
  back.textContent='← Назад';
  back.setAttribute('aria-label',guest?'Назад к бесплатным играм':'Назад в каталог игр');
  const header=back.closest?.('.game-top');
  header?.addEventListener('toggle',event=>{
   const open=event.target;
   if(open.tagName!=='DETAILS'||!open.open)return;
   for(const panel of header.querySelectorAll('details[open]')){
    if(panel!==open)panel.open=false;
   }
  },true);
  header?.addEventListener('keydown',event=>{
   if(event.key!=='Escape')return;
   const open=header.querySelector('details[open]');
   if(!open)return;
   event.preventDefault();
   open.open=false;
   open.querySelector('summary')?.focus();
  });
  try{
   if(window.parent&&window.parent!==window&&window.parent.LogoGameHost?.join(window))return;
  }catch{}
 }
 let initialized;
 function sync() {
  const tg=window.Telegram?.WebApp;
  if (!tg?.initData||tg===initialized) return tg;
  initialized=tg;
  try { tg.ready(); } catch {}
  if (tg.isFullscreen) return tg;
  try { tg.expand(); } catch {}
  try {
   if (tg.isVersionAtLeast?.('8.0')) tg.requestFullscreen?.();
  } catch {}
  return tg;
 }
 window.LogoViewport={sync};
 document.querySelector('script[src*="telegram-web-app.js"]')?.addEventListener('load',sync);
 window.addEventListener('pageshow',event => {
  if (event.persisted) initialized=undefined;
  sync();
 });
 sync();
})();
