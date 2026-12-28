import type { Env } from './telegram';
import { now } from './telegram';

export type Tier = 1 | 2 | 3;
export const plans = [
 { tier: 1, title: 'Старт', price: 300 },
 { tier: 2, title: 'Развитие', price: 600 },
 { tier: 3, title: 'Профи', price: 1000 },
] as const;
export function getPlan(tier: unknown) { return plans.find(p => p.tier === tier); }
// Temporary launch mode; switch to false for normal subscription access.
export const DEMO_RELEASE = false;
export function demoFullAccess(env: Env) { return env.DEMO_FULL_ACCESS === undefined ? DEMO_RELEASE : env.DEMO_FULL_ACCESS === 'true'; }
export function paymentsEnabled(env: Env) { return !demoFullAccess(env) && env.PAYMENTS_ENABLED === 'true'; }
// Exactly one configured Telegram account; never trust a client-supplied role or username.
export function isAdmin(env: Env, id: number) {
 return Number.isSafeInteger(id) && id > 0 && env.ADMIN_TELEGRAM_ID?.trim() === String(id);
}

export async function entitlement(env: Env, id: number) {
 // Legacy paid access remains valid as tier 1 until its paid period ends.
 const row = await env.DB.prepare(`SELECT tier, expires_at FROM (
  SELECT tier, MAX(expires_at) AS expires_at FROM tier_payments WHERE telegram_id=? GROUP BY tier
  UNION ALL SELECT 1 AS tier, expires_at FROM subscriptions WHERE telegram_id=?
 ) WHERE expires_at>? ORDER BY tier DESC, expires_at DESC LIMIT 1`).bind(id,id,now()).first<{tier:Tier;expires_at:number}>();
 return { tier: row?.tier ?? 0, expiresAt: row?.expires_at ?? null };
}

export function parseOrder(raw: unknown) {
 try {
  if(typeof raw !== 'string') return null;
  const p = JSON.parse(raw);
  if(!Number.isSafeInteger(p.telegram_id) || p.telegram_id <= 0 || !getPlan(p.tier) || typeof p.order !== 'string' || !/^[a-f0-9-]{36}$/.test(p.order)) return null;
  return { id: p.telegram_id as number, tier: p.tier as Tier, order: p.order as string };
 } catch { return null; }
}
