// A single playback controller owns the app's music and game feedback.
(() => {
 let owner;
 try{
  if(window.parent&&window.parent!==window)owner=window.parent.LogoGameHost?.feedbackFor(window);
 }catch{}
 if(owner){
  window.LogoFeedback=owner;
  owner.connect(document);
  return;
 }

 const defaults={music:true,sound:true,vibration:true};
 const musicVolume=.50;
 const speechMusicVolume=.025;
 const effectBoost=2;
 let settings={...defaults};
 try{settings={...defaults,...JSON.parse(localStorage.getItem('logo-feedback')||'{}')};}catch{}
 const mounted=new WeakSet();
 let context,music,missing=false,timer,interacted=false,gameDocument;
 try{interacted=sessionStorage.getItem('logo-music-started')==='1';}catch{}

 function playEffect(kind){
  if(!settings.sound)return;
  if(kind==='tap')tone(520,.055,.025);
  else if(kind==='correct'){tone(660,.15,.035);tone(880,.2,.035,.09);}
  else{tone(350,.14,.026);tone(270,.18,.022,.1);}
 }
 function tone(frequency,duration,gain,offset=0){
  try{
   if(!context){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(Context)context=new Context();
   }
   if(context?.state==='suspended')context.resume().catch(()=>{});
   if(!context)return;
   const oscillator=context.createOscillator(),level=context.createGain(),time=context.currentTime+offset;
   oscillator.type='sine';
   oscillator.frequency.setValueAtTime(frequency,time);
   level.gain.setValueAtTime(.0001,time);
   level.gain.exponentialRampToValueAtTime(gain*effectBoost,time+.012);
   level.gain.exponentialRampToValueAtTime(.0001,time+duration);
   oscillator.connect(level);
   level.connect(context.destination);
   oscillator.start(time);
   oscillator.stop(time+duration);
  }catch{}
 }
 function vibrate(correct){
  if(!settings.vibration)return;
  try{
   const haptic=window.Telegram?.WebApp?.HapticFeedback;
   if(haptic?.notificationOccurred)haptic.notificationOccurred(correct?'success':'error');
   else navigator.vibrate?.(correct?35:[35,40,35]);
  }catch{}
 }
 function startMusic(){
  if(!settings.sound||!settings.music||missing||document.hidden||!interacted)return;
  try{
   if(!music){
    music=new Audio('/game-assets/audio/background.mp3');
    music.loop=true;
    music.preload='none';
    music.volume=musicVolume;
    music.addEventListener('error',()=>{missing=true;refresh();});
    music.addEventListener('loadedmetadata',()=>{
     try{
      const saved=Number(sessionStorage.getItem('logo-music-time')||0);
      if(Number.isFinite(saved)&&music.duration>0)music.currentTime=saved%music.duration;
     }catch{}
    });
   }
   if(music.paused)music.play().catch(()=>{});
  }catch{}
 }
 function pauseMusic(){
  if(!music)return;
  try{sessionStorage.setItem('logo-music-time',String(music.currentTime));}catch{}
  music.pause();
 }
 function duck(){
  if(!music)return;
  music.volume=speechMusicVolume;
  clearTimeout(timer);
  timer=setTimeout(()=>{if(music)music.volume=musicVolume;},2500);
 }
 function refresh(){
  for(const doc of [document,gameDocument]){
   doc?.querySelectorAll('[data-feedback-toggle]').forEach(button=>{
    const key=button.dataset.feedbackToggle;
    const active=settings[key]&&(key!=='music'||settings.sound&&!missing);
    button.setAttribute('aria-pressed',String(active));
    if(key==='music')button.disabled=missing||!settings.sound;
    const label={music:'Музыка',sound:'Звук',vibration:'Вибро'}[key];
    button.textContent=label+': '+(key==='music'&&missing?'недоступна':active?'вкл':'выкл');
   });
  }
 }
 function toggle(key){
  settings[key]=!settings[key];
  try{localStorage.setItem('logo-feedback',JSON.stringify(settings));}catch{}
  if(key==='sound'||key==='music'){
   if(settings.sound&&settings.music)startMusic();
   else pauseMusic();
   if(key==='sound'&&!settings.sound){
    try{
     window.speechSynthesis?.cancel();
     gameDocument?.defaultView?.speechSynthesis?.cancel();
    }catch{}
   }
  }
  if(key==='vibration'&&!settings.vibration)try{navigator.vibrate?.(0);}catch{}
  refresh();
 }
 function mount(doc){
  const panel=doc.getElementById('game-feedback-settings')||doc.getElementById('profile-feedback');
  const header=doc.querySelector('.game-top,.top');
  if(!panel&&!header)return;
  const controls=doc.createElement('div');
  controls.className='feedback-controls';
  controls.setAttribute('aria-label','Настройки звука и вибрации');
  for(const key of ['sound','music','vibration']){
   const button=doc.createElement('button');
   button.type='button';
   button.dataset.feedbackToggle=key;
   button.onclick=()=>toggle(key);
   controls.append(button);
  }
  if(panel)panel.append(controls);
  else header.after(controls);
  refresh();
 }
 function connect(doc){
  if(doc!==document)gameDocument=doc;
  if(mounted.has(doc))return;
  mounted.add(doc);
  doc.addEventListener('click',event=>{
   interacted=true;
   try{sessionStorage.setItem('logo-music-started','1');}catch{}
   if(event.target.closest?.('button,a')&&!event.target.closest?.('[data-feedback-toggle]'))playEffect('tap');
   startMusic();
  },true);
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',()=>mount(doc),{once:true});
  else mount(doc);
 }
 window.LogoFeedback={
  answer(correct){playEffect(correct?'correct':'wrong');vibrate(correct);},
  duck,canSpeak:()=>settings.sound,
  connect,
  disconnect(doc){
   if(!doc||gameDocument!==doc)return;
   try{doc.defaultView?.speechSynthesis?.cancel();}catch{}
   gameDocument=null;
   clearTimeout(timer);
   if(music)music.volume=musicVolume;
  }
 };
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pauseMusic();else startMusic();
 });
 window.addEventListener('pagehide',pauseMusic);
 window.addEventListener('pageshow',startMusic);
 connect(document);
 if(interacted)startMusic();
})();
