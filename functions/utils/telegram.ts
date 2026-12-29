export interface Env { DB: D1Database; BOT_TOKEN: string; WEBHOOK_SECRET: string; APP_URL: string; SUPPORT_CONTACT: string; PAYMENTS_ENABLED?: string; DEMO_FULL_ACCESS?: string; ADMIN_TELEGRAM_ID?: string }
export const now = () => Math.floor(Date.now()/1000);
export const PERIOD = 2592000;
export const PRICE = 100;
const enc = new TextEncoder();
async function hmac(key: string | ArrayBuffer, value: string) {
 const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, {name:'HMAC',hash:'SHA-256'},false,['sign']);
 return crypto.subtle.sign('HMAC',k,enc.encode(value));
}
const hex = (b:ArrayBuffer) => Array.from(new Uint8Array(b), x=>x.toString(16).padStart(2,'0')).join('');
export function equal(a:string,b:string) { if(a.length!==b.length)return false; let d=0; for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i); return d===0; }
export function json(data:unknown,status=200,headers:Record<string,string>={}) {return Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}})}
export interface TelegramProfile { id:number; firstName:string; lastName:string; username:string|null }
export async function validateProfile(raw:string,env:Env):Promise<TelegramProfile|null>{
 try { const p=new URLSearchParams(raw); const hash=p.get('hash'); if(!hash || !/^[a-f0-9]{64}$/.test(hash))return null;
 const keys=new Set<string>(); for(const [k] of p){if(keys.has(k))return null;keys.add(k)}
 p.delete('hash'); p.sort(); const check=Array.from(p,([k,v])=>`${k}=${v}`).join('\n');
 if(!equal(hash,hex(await hmac(await hmac('WebAppData',env.BOT_TOKEN),check))))return null;
 const date=Number(p.get('auth_date')); if(!Number.isSafeInteger(date)||date>now()+60||now()-date>86400)return null;
 const user=JSON.parse(p.get('user')||'null');const id=user?.id;
 if(!Number.isSafeInteger(id)||id<=0)return null;
 const name=(value:unknown)=>typeof value==='string'?value.trim().slice(0,128):'';
 const username=typeof user.username==='string'&&/^[a-zA-Z0-9_]{1,32}$/.test(user.username)?user.username:null;
 return {id,firstName:name(user.first_name),lastName:name(user.last_name),username};
 }catch{return null}
}
export async function validate(raw:string,env:Env):Promise<number|null>{return (await validateProfile(raw,env))?.id ?? null}
export async function authenticateProfile(req:Request,env:Env){let raw=req.headers.get('X-Telegram-Init-Data'); if(!raw){try{raw=(await req.json<{initData:string}>()).initData}catch{return null}} return typeof raw==='string'?validateProfile(raw,env):null}
export async function authenticate(req:Request,env:Env){return (await authenticateProfile(req,env))?.id ?? null}
export async function subscription(env:Env,id:number){return env.DB.prepare('SELECT expires_at,is_canceled FROM subscriptions WHERE telegram_id=?').bind(id).first<{expires_at:number,is_canceled:number}>()}
export const clearSessionCookie = 'session=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0';
export async function cookie(env:Env,id:number){const end=now()+3600;const data=`${id}.${end}`;return `session=${data}.${hex(await hmac(env.BOT_TOKEN,'session:v1:'+data))}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=${Math.max(0,end-now())}`}
export async function session(req:Request,env:Env){if(!env.BOT_TOKEN?.trim())return null;const v=req.headers.get('Cookie')?.match(/(?:^|;\s*)session=([^;]+)/)?.[1];if(!v)return null;const [id,end,sig,...rest]=v.split('.');if(rest.length||!sig||!/^\d+$/.test(id)||!/^\d+$/.test(end)||!Number.isSafeInteger(Number(end))||Number(end)<=now()||!Number.isSafeInteger(Number(id))||Number(id)<=0)return null;return equal(sig,hex(await hmac(env.BOT_TOKEN,`session:v1:${id}.${end}`)))?Number(id):null}
export async function bot(env:Env,method:string,body:unknown){const r=await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json<{ok:boolean,result:any}>();if(!r.ok||!j.ok)throw new Error('Telegram API failed: '+method);return j.result}
export function payload(raw:string):number|null{try{const id=JSON.parse(raw).telegram_id;return Number.isSafeInteger(id)&&id>0?id:null}catch{return null}}
