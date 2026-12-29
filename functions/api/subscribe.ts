import type { Env } from '../utils/telegram';
import { authenticate, now, bot, json, PERIOD } from '../utils/telegram';
import { entitlement, getPlan, paymentsEnabled } from '../utils/tiers';

export const onRequestPost: PagesFunction<Env> = async ({request,env}) => {
 if (!paymentsEnabled(env)) return json({error:'PAYMENTS_DISABLED'},503);
 try {
  const id = await authenticate(request.clone(), env);
  if (!id) return json({error:'INVALID_INIT_DATA'},401);
  const body = await request.json<{tier?:unknown}>();
  const plan = getPlan(body?.tier);
  if (!plan) return json({error:'INVALID_TIER'},400);
  // Avoid simultaneous recurring charges: a new tier may be bought after expiry.
  if ((await entitlement(env,id)).tier > 0) return json({error:'ACTIVE_SUBSCRIPTION'},409);
  const order = crypto.randomUUID();
  const timestamp = now();
  const inserted = await env.DB.prepare(`INSERT INTO subscription_orders(order_id,telegram_id,tier,expires_at)
   SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM subscription_orders WHERE telegram_id=? AND paid=0 AND expires_at>?)`)
   .bind(order,id,plan.tier,timestamp+900,id,timestamp).run();
  if (!inserted.meta.changes) return json({error:'ORDER_PENDING'},409);
  try {
   const invoiceUrl = await bot(env,'createInvoiceLink',{title:`ЛогоКлуб: ${plan.title}`,description:`Доступ к уровням 1–${plan.tier} на 30 дней`,payload:JSON.stringify({telegram_id:id,tier:plan.tier,order}),provider_token:'',currency:'XTR',prices:[{label:`${plan.title} • 30 дней`,amount:plan.price}],subscription_period:PERIOD});
   return json({invoiceUrl});
  } catch {
   await env.DB.prepare('DELETE FROM subscription_orders WHERE order_id=? AND checkout_id IS NULL AND paid=0').bind(order).run();
   return json({error:'INVOICE_UNAVAILABLE'},503);
  }
 } catch { return json({error:'SUBSCRIPTION_UNAVAILABLE'},503); }
};
