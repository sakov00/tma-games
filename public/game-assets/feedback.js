// Shared, small UI feedback: isolated synthesized sound effects, not music.
(()=>{
 const defaults={music:true,sound:true,vibration:true};
 let settings={...defaults};try{settings={...defaults,...JSON.parse(localStorage.getItem('logo-feedback')||'{}')};}catch{}
 let context, music, missing=false, timer, interacted=false;try{interacted=sessionStorage.getItem('logo-music-started')==='1';}catch{}
 const save=()=>{try{localStorage.setItem('logo-feedback',JSON.stringify(settings));}catch{}};
 const audio=()=>{if(!context){const C=window.AudioContext||window.webkitAudioContext;if(C)context=new C();}if(context?.state==='suspended')context.resume().catch(()=>{});return context;};
 function tone(f,d,g,offset=0){try{const c=audio();if(!c)return;const o=c.createOscillator(),v=c.createGain(),t=c.currentTime+offset;o.type='sine';o.frequency.setValueAtTime(f,t);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v);v.connect(c.destination);o.start(t);o.stop(t+d+.02);}catch{}}
 function play(kind){if(!settings.sound)return;if(kind==='tap')tone(520,.055,.025);else if(kind==='correct'){tone(660,.15,.035);tone(880,.2,.035,.09);}else{tone(350,.14,.026);tone(270,.18,.022,.1);}}
 function vibrate(kind){if(!settings.vibration)return;try{const h=window.Telegram?.WebApp?.HapticFeedback;if(h?.notificationOccurred){h.notificationOccurred(kind==='correct'?'success':'error');return;}navigator.vibrate?.(kind==='correct'?35:[35,40,35]);}catch{}}
 function startMusic(){if(!settings.sound||!settings.music||missing||document.hidden||!interacted)return;try{if(!music){music=new Audio('/game-assets/audio/background.mp3');music.loop=true;music.preload='none';music.volume=.10;music.addEventListener('error',()=>{missing=true;refresh();});music.addEventListener('loadedmetadata',()=>{try{const at=Number(sessionStorage.getItem('logo-music-time')||0);if(Number.isFinite(at)&&music.duration>0)music.currentTime=at%music.duration;}catch{}});}music.play().catch(()=>{});}catch{}}
 function remember(){if(music){try{sessionStorage.setItem('logo-music-time',String(music.currentTime));}catch{}}}
 function duck(){if(music){music.volume=.025;clearTimeout(timer);timer=setTimeout(()=>{if(music)music.volume=.10;},2500);}}
 function refresh(){document.querySelectorAll('[data-feedback-toggle]').forEach(b=>{const key=b.dataset.feedbackToggle;const active=settings[key]&&(key!=='music'||settings.sound&&!missing);b.setAttribute('aria-pressed',String(active));if(key==='music')b.disabled=missing||!settings.sound;b.textContent=({music:'Музыка',sound:'Звук',vibration:'Вибро'})[key]+': '+(key==='music'&&missing?'недоступна':active?'вкл':'выкл');});}
 function mount(){const preferencePanel=document.getElementById('game-feedback-settings')||document.getElementById('profile-feedback');const parent=document.querySelector('.game-top,.top');if(!parent&&!preferencePanel)return;const controls=document.createElement('div');controls.className='feedback-controls';controls.setAttribute('aria-label','Настройки звука и вибрации');for(const key of ['sound','music','vibration']){const b=document.createElement('button');b.type='button';b.dataset.feedbackToggle=key;b.onclick=()=>{settings[key]=!settings[key];save();if(key==='sound'||key==='music'){if(settings.sound&&settings.music)startMusic();else {remember();music?.pause();}if(key==='sound'&&!settings.sound){try{window.speechSynthesis?.cancel();}catch{} }}if(key==='vibration'&&!settings.vibration){try{navigator.vibrate?.(0);}catch{}}refresh();};controls.append(b);}if(preferencePanel)preferencePanel.append(controls);else parent.after(controls);refresh();}
 document.addEventListener('click',ev=>{interacted=true;try{sessionStorage.setItem('logo-music-started','1');}catch{}if(ev.target.closest?.('button,a')&&!ev.target.closest?.('[data-feedback-toggle]'))play('tap');startMusic();},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){remember();music?.pause();}else startMusic();});
 window.addEventListener('pagehide',()=>{remember();music?.pause();});
 window.addEventListener('pageshow',startMusic);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
 if(interacted)startMusic();
 window.LogoFeedback={answer(correct){play(correct?'correct':'wrong');vibrate(correct?'correct':'wrong');},duck,canSpeak:()=>settings.sound};
})();
