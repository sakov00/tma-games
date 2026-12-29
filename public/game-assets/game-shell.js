(() => {
 const back=document.getElementById('game-back');
 if (back) {
  const guest=new URLSearchParams(location.search).get('demo')==='1';
  back.href=guest?'/demo/':'/#catalog';
  back.textContent='← Назад';
  back.setAttribute('aria-label',guest?'Назад к бесплатным играм':'Назад в каталог игр');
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
