// Repack existing archive manifests from edited local JPEGs.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'assets','game-art');
const bundles=(await fs.readdir(dir)).filter(f=>/^part-\d+\.json\.gz$/.test(f)).sort();
const prepared=[];
for(const name of bundles){
 const archive=path.join(dir,name),old=JSON.parse(gunzipSync(await fs.readFile(archive)).toString());
 const records=[];
 for(const {file} of old){
  if(!/^public\/game-assets\/(art|covers)\/[a-z0-9-]+\.jpg$/.test(file))throw Error('Invalid archive path');
  const bytes=await fs.readFile(path.join(root,file));
  if(bytes.readUInt16BE(0)!==0xffd8)throw Error('Not a JPEG: '+file);
  records.push({file,sha256:createHash('sha256').update(bytes).digest('hex'),data:bytes.toString('base64')});
 }
 prepared.push([archive,gzipSync(JSON.stringify(records),{level:9})]);
}
for(const [archive,data] of prepared)await fs.writeFile(archive,data);
console.log(`Repacked ${prepared.length} game art bundles.`);
