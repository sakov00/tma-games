// Reconstruct packed JPEG assets at build/install time. No network or dependency.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.join(root,'assets','game-art');
const target=process.argv[2]?path.resolve(process.argv[2]):root;
const files=(await fs.readdir(source).catch(e=>{if(e.code==='ENOENT')return [];throw e;})).filter(f=>/^part-\d+\.json\.gz$/.test(f)).sort();
let written=0, verified=0;
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const file of files){
 const records=JSON.parse(gunzipSync(await fs.readFile(path.join(source,file))).toString('utf8'));
 for(const {file,sha256,data} of records){
  if(!/^public\/game-assets\/(art|covers)\/[a-z0-9-]+\.jpg$/.test(file))throw Error('Invalid packed art path');
  const bytes=Buffer.from(data,'base64');if(bytes.readUInt16BE(0)!==0xffd8||hash(bytes)!==sha256)throw Error('Corrupt packed art: '+file);
  const output=path.join(target,file);await fs.mkdir(path.dirname(output),{recursive:true});
  const existing=await fs.readFile(output).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
  if(existing){if(hash(existing)!==sha256)throw Error('Local art differs from pack; update the pack before building: '+file);verified++;continue;}
  await fs.writeFile(output,bytes,{flag:'wx'});written++;
 }
}
console.log(`Game art: ${written} restored, ${verified} verified.`);
