import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const script=readFileSync(new URL('../public/game-assets/feedback.js',import.meta.url),'utf8');
function boot(saved=new Map(),session=new Map()){
 const controls=[],tracks=[],tones=[],vibrations=[],docEvents={},windowEvents=[];let speechCancelled=0;
 const storage=map=>({getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)});
 const node=()=>({dataset:{},children:[],attributes:{},setAttribute(k,v){this.attributes[k]=v;},append(el){this.children.push(el);}});
 const head={after:el=>controls.push(...el.children)};
 const doc={hidden:false,readyState:'complete',getElementById:()=>null,querySelector:()=>head,querySelectorAll:()=>controls,createElement:node,addEventListener:(k,fn)=>docEvents[k]=fn};
 class Audio{constructor(src){this.src=src;this.currentTime=0;this.duration=25;this.paused=true;this.events={};tracks.push(this);}addEventListener(k,fn){this.events[k]=fn;}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}}
 class AudioContext{constructor(){this.currentTime=0;this.destination={};}createOscillator(){return {frequency:{setValueAtTime(){}},connect(){},start(){tones.push('tone');},stop(){}};}createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}}
 const window={AudioContext,speechSynthesis:{cancel:()=>speechCancelled++},addEventListener:(k,fn)=>windowEvents[k]=fn};
 const navigator={vibrate:v=>vibrations.push(v)};
 const context=createContext({window,document:doc,navigator,Audio,localStorage:storage(saved),sessionStorage:storage(session),setTimeout:()=>1,clearTimeout(){}});runInContext(script,context);
 const toggle=k=>{const b=controls.find(b=>b.dataset.feedbackToggle===k);assert.ok(b);assert.ok(!b.disabled);docEvents.click({target:{closest:q=>q==='[data-feedback-toggle]'?b:null}});b.onclick();return b;};
 const tap=()=>docEvents.click({target:{closest:q=>q==='button,a'?{}:null}});
 return {controls,tracks,tones,vibrations,doc,docEvents,windowEvents,toggle,tap,feedback:window.LogoFeedback,speechCancelled:()=>speechCancelled,saved,session};
}

test('master sound, music and vibration controls preserve independent settings across pages',()=>{
 const a=boot();assert.equal(a.tracks.length,0);a.tap();assert.equal(a.tracks.length,1);const track=a.tracks[0];assert.equal(track.src,'/game-assets/audio/background.mp3');assert.equal(track.loop,true);assert.equal(track.paused,false);
 a.feedback.answer(true);assert.equal(a.tones.length,3);assert.deepEqual(a.vibrations,[35]);
 a.toggle('music');assert.equal(track.paused,true);a.feedback.answer(false);assert.equal(a.tones.length,5);
 a.toggle('music');assert.equal(track.paused,false);track.currentTime=8;
 a.toggle('sound');assert.equal(track.paused,true);assert.equal(a.feedback.canSpeak(),false);assert.equal(a.speechCancelled(),1);assert.equal(a.controls.find(b=>b.dataset.feedbackToggle==='music').disabled,true);
 a.feedback.answer(true);assert.equal(a.tones.length,5);assert.equal(a.vibrations.length,3);
 a.toggle('vibration');assert.equal(a.vibrations.at(-1),0);a.feedback.answer(false);assert.equal(a.vibrations.at(-1),0);
 const b=boot(a.saved,a.session);assert.equal(b.feedback.canSpeak(),false);assert.equal(b.tracks.length,0);b.toggle('sound');assert.equal(b.feedback.canSpeak(),true);assert.equal(b.tracks.length,1);assert.equal(b.tracks[0].paused,false);b.tracks[0].events.loadedmetadata();assert.equal(b.tracks[0].currentTime,8);b.feedback.answer(true);assert.equal(b.tones.length,2);assert.equal(b.vibrations.length,0);
});

test('opening and closing a game reuses the already playing loop and shares its controls',()=>{
 const app=boot();
 app.tap();
 const player=app.tracks[0];
 player.currentTime=12;
 const controls=[];
 const element=()=>({dataset:{},children:[],textContent:'',setAttribute(){},append(node){this.children.push(node);}});
 const game={
  readyState:'complete',
  getElementById:()=>({append:node=>controls.push(...node.children)}),
  querySelector:()=>null,
  querySelectorAll:()=>controls,
  createElement:element,
  addEventListener(){}
 };
 app.feedback.connect(game);
 app.feedback.connect(game);
 assert.equal(controls.length,3);
 assert.equal(app.tracks.length,1);
 assert.equal(player.currentTime,12);
 assert.equal(player.paused,false);
 const music=controls.find(button=>button.dataset.feedbackToggle==='music');
 music.onclick();
 assert.equal(player.paused,true);
 assert.equal(app.controls.find(button=>button.dataset.feedbackToggle==='music').textContent,'Музыка: выкл');
 music.onclick();
 app.feedback.disconnect(game);
 assert.equal(app.tracks.length,1);
 assert.equal(player.currentTime,12);
 assert.equal(player.paused,false);
 assert.equal(player.loop,true);
});

test('music file exists, has MP3 frames and stays below 1 MB',()=>{const b=readFileSync(new URL('../public/game-assets/audio/background.mp3',import.meta.url));assert.ok(b.length>10000&&b.length<1024*1024);const start=b.subarray(0,3).toString()==='ID3'?10+((b[6]<<21)|(b[7]<<14)|(b[8]<<7)|b[9]):0;assert.ok(b.subarray(start,start+10000).some((n,i,arr)=>n===255&&(arr[i+1]&0xe0)===0xe0));});
