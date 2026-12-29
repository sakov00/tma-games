(() => {
 const back=document.getElementById('game-back');
 const guest=new URLSearchParams(location.search).get('demo')==='1';
 back.href=guest?'/demo/':'/#catalog';
 back.textContent='← Назад';
 back.setAttribute('aria-label',guest?'Назад к бесплатным играм':'Назад в каталог игр');
 let requested=false;
 function enterGame() {
  const tg=window.Telegram?.WebApp;
  if (!tg?.initData||requested) return;
  requested=true;
  try { tg.ready(); tg.expand(); } catch {}
  try {
   if (tg.isVersionAtLeast('8.0')&&!tg.isFullscreen) tg.requestFullscreen();
  } catch {}
 }
 function leaveGame() {
  const tg=window.Telegram?.WebApp;
  try { if (tg?.isFullscreen) tg.exitFullscreen(); } catch {}
 }
 back.addEventListener('click',leaveGame);
 document.querySelector('script[src*="telegram-web-app.js"]')?.addEventListener('load',enterGame);
 window.addEventListener('pageshow',event => {
  if (event.persisted) requested=false;
  enterGame();
 });
 enterGame();
})();
