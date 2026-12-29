import fs from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile);
const manifest=JSON.parse(await fs.readFile('.local-tools/art-verified.json','utf8'));
const artPath='public/game-assets/art.js', dictionaryPath='public/game-assets/dictionary.js';
let art=await fs.readFile(artPath,'utf8'), dict=await fs.readFile(dictionaryPath,'utf8');
const mapping={}, words=[], jobs=[];
for(const [i,sheet] of manifest.entries()){
 const png=`.local-tools/${sheet.key}.png`;
 await fs.writeFile(png,Buffer.from(await fs.readFile(`.local-tools/${sheet.key}.b64`,'utf8'),'base64'));
 const {stdout}=await exec('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0:s=x',png]);
 const [w,h]=stdout.trim().split('x').map(Number);
 for(const [j,word] of sheet.words.entries()){
  if(!word||mapping[word]||art.includes(word))continue;
  const file=String.fromCharCode(101+i)+String(j+1).padStart(2,'0')+'.jpg';
  const x=Math.round(j%7*w/7)+7,y=Math.round(Math.floor(j/7)*h/7)+7;
  const cw=Math.round((j%7+1)*w/7)-x-7,ch=Math.round((Math.floor(j/7)+1)*h/7)-y-7;
  mapping[word]='/game-assets/art/'+file;words.push([word,sheet.category]);
  jobs.push(()=>exec('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','1','-i',png,'-vf',`crop=${cw}:${ch}:${x}:${y}:exact=1,scale=192:192:flags=lanczos,setsar=1`,'-frames:v','1','-q:v','7','-threads','1','public/game-assets/art/'+file]));
 }
}
let next=0;await Promise.all(Array.from({length:6},async()=>{while(next<jobs.length)await jobs[next++]();}));
art=art.replace(' const covers=',` Object.assign(files,${JSON.stringify(mapping)});\n const covers=`);
dict=dict.replace('// Text vocabulary by semantic field.',`for(const [word,category] of ${JSON.stringify(words)}) if(!exerciseWords.some(x=>x.word===word))exerciseWords.push({word,category,icon:''});\n\n// Text vocabulary by semantic field.`);
await fs.writeFile(artPath,art);await fs.writeFile(dictionaryPath,dict);console.log('Added illustrated words:',words.length);
