import type { Env } from '../utils/telegram';
import { equal,bot,json,payload,PRICE,now } from '../utils/telegram';
import { entitlement,getPlan,parseOrder,paymentsEnabled,plans } from '../utils/tiers';
export const onRequestPost:PagesFunction<Env>=async({request,env})=>{
 if(!env.WEBHOOK_SECRET||!equal(request.headers.get('X-Telegram-Bot-Api-Secret-Token')||'',env.WEBHOOK_SECRET))return json({ok:false},403);
 const u=await request.json<any>(); const q=u.pre_checkout_query;
 if(q){
  const order=parseOrder(q.invoice_payload); const plan=getPlan(order?.tier); let ok=false;
  if(paymentsEnabled(env)&&order&&plan&&q.currency==='XTR'&&q.total_amount===plan.price&&order.id===q.from?.id&&typeof q.id==='string'&&(await entitlement(env,order.id)).tier===0){
   const approved=await env.DB.prepare(`UPDATE subscription_orders SET checkout_id=?,expires_at=MAX(expires_at,?) WHERE order_id=? AND telegram_id=? AND tier=? AND paid=0 AND expires_at>? AND (checkout_id IS NULL OR checkout_id=?)`).bind(q.id,now()+86400,order.order,order.id,order.tier,now(),q.id).run();
   ok=approved.meta.changes>0;
  }
  await bot(env,'answerPreCheckoutQuery',{pre_checkout_query_id:q.id,ok,...(!ok?{error_message:'Платёж недоступен или подписка уже активна'}:{})});return json({ok:true});
 }
 const m=u.message; if(!m)return json({ok:true}); const p=m.successful_payment;
 if(p){
  if(p.currency!=='XTR'||!p.is_recurring||!Number.isSafeInteger(p.subscription_expiration_date)||p.subscription_expiration_date<=0||typeof p.telegram_payment_charge_id!=='string'||!p.telegram_payment_charge_id)return json({ok:false},400);
  const order=parseOrder(p.invoice_payload); const plan=getPlan(order?.tier);
  if(order&&plan){
   if(order.id!==m.from?.id||p.total_amount!==plan.price)return json({ok:false},400);
   const issued=await env.DB.prepare('SELECT checkout_id,paid FROM subscription_orders WHERE order_id=? AND telegram_id=? AND tier=?').bind(order.order,order.id,order.tier).first<{checkout_id:string|null;paid:number}>();
   if(!issued||!issued.checkout_id)return json({ok:false},400);
   // D1 batch is atomic; the Telegram charge ID makes webhook delivery idempotent.
   await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO tier_payments(charge_id,order_id,telegram_id,tier,expires_at) VALUES (?,?,?,?,?)').bind(p.telegram_payment_charge_id,order.order,order.id,order.tier,p.subscription_expiration_date),
    env.DB.prepare('UPDATE subscription_orders SET paid=1 WHERE order_id=?').bind(order.order),
   ]);return json({ok:true});
  }
  // Preserve already-issued legacy subscriptions only; no new 100-star invoices.
  const id=payload(p.invoice_payload);
  if(!id||id!==m.from?.id||p.total_amount!==PRICE||p.is_first_recurring)return json({ok:false},400);
  const legacy=await env.DB.prepare('SELECT telegram_id FROM subscriptions WHERE telegram_id=?').bind(id).first();
  if(!legacy)return json({ok:false},400);
  await env.DB.prepare('INSERT OR IGNORE INTO payments VALUES (?,?,?)').bind(p.telegram_payment_charge_id,id,p.subscription_expiration_date).run();return json({ok:true});
 }
 const cmd=m.text?.split(/\s/)[0]?.split('@')[0];const chat_id=m.chat?.id;
 const priceList=plans.map(plan=>plan.price).join(' / ');
 if(cmd==='/start')await bot(env,'sendMessage',{chat_id,text:`ЛогоКлуб — русскоязычные речевые игры. Шесть бесплатных игр и уровни ${priceList} ⭐ за 30 дней.`,reply_markup:{inline_keyboard:[[{text:'Открыть каталог',web_app:{url:env.APP_URL}}]]}});
 if(cmd==='/terms')await bot(env,'sendMessage',{chat_id,text:`Уровни: ${priceList} Stars за 30 дней, высший включает предыдущие. Автопродление; отмена через управление подписками Telegram. Новый уровень доступен для покупки после окончания действующей подписки. Поддержка: ${env.SUPPORT_CONTACT}.`});
 if(cmd==='/paysupport')await bot(env,'sendMessage',{chat_id,text:`Вопросы оплаты и возвратов: ${env.SUPPORT_CONTACT}. Укажите дату и описание платежа.`});
 return json({ok:true});
};
