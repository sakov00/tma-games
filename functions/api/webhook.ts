import {Env,equal,bot,json,payload,PRICE,now,subscription} from '../utils/telegram';
export const onRequestPost:PagesFunction<Env>=async({request,env})=>{
 if(!env.WEBHOOK_SECRET||!equal(request.headers.get('X-Telegram-Bot-Api-Secret-Token')||'',env.WEBHOOK_SECRET))return json({ok:false},403);
 const u=await request.json<any>(); const q=u.pre_checkout_query;
 if(q){const valid=q.currency==='XTR'&&q.total_amount===PRICE&&payload(q.invoice_payload)===q.from.id;const s=valid?await subscription(env,q.from.id):null;const ok=valid&&(!s||s.expires_at<=now());await bot(env,'answerPreCheckoutQuery',{pre_checkout_query_id:q.id,ok,...(!ok?{error_message:'Платёж недоступен или подписка уже активна'}:{})});return json({ok:true})}
 const m=u.message; if(!m)return json({ok:true}); const p=m.successful_payment;
 if(p){const id=payload(p.invoice_payload);if(!id||id!==m.from?.id||p.currency!=='XTR'||p.total_amount!==PRICE||!p.is_recurring||!Number.isSafeInteger(p.subscription_expiration_date)||!p.telegram_payment_charge_id)return json({ok:false},400);
 await env.DB.prepare('INSERT OR IGNORE INTO payments VALUES (?,?,?)').bind(p.telegram_payment_charge_id,id,p.subscription_expiration_date).run();return json({ok:true})}
 const cmd=m.text?.split(/\s/)[0]?.split('@')[0];const chat_id=m.chat?.id;
 if(cmd==='/start')await bot(env,'sendMessage',{chat_id,text:'Игровой клуб — 100 ⭐ каждые 30 дней.',reply_markup:{inline_keyboard:[[{text:'Открыть каталог',web_app:{url:env.APP_URL}}]]}});
 if(cmd==='/terms')await bot(env,'sendMessage',{chat_id,text:`100 Stars за 30 дней, автоматическое продление. Отмена через управление подписками Telegram; доступ сохраняется до окончания оплаченного периода. Поддержка: ${env.SUPPORT_CONTACT}.`});
 if(cmd==='/paysupport')await bot(env,'sendMessage',{chat_id,text:`Вопросы оплаты и возвратов: ${env.SUPPORT_CONTACT}. Укажите дату и описание платежа.`});
 return json({ok:true});
};
