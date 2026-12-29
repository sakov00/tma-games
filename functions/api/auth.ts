import type { Env } from '../utils/telegram';
import { authenticateProfile, now, cookie, json, clearSessionCookie } from '../utils/telegram';
import { catalogWithLikes } from '../utils/games';
import { entitlement, plans, paymentsEnabled, demoFullAccess, isAdmin } from '../utils/tiers';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
 if (!env.BOT_TOKEN?.trim() || !env.DB) {
  console.error('Auth configuration unavailable');
  return json({ ok: false, error: 'AUTH_UNAVAILABLE' }, 503);
 }

 try {
  const profile = await authenticateProfile(request, env);
  if (!profile) return json({ ok: false, error: 'INVALID_INIT_DATA' }, 401, {
   'Set-Cookie': clearSessionCookie,
  });
  const id = profile.id;

  const timestamp = now();
  await env.DB.prepare(`INSERT INTO users (telegram_id, created_at, last_seen_at)
   VALUES (?, ?, ?)
   ON CONFLICT(telegram_id) DO UPDATE SET last_seen_at = MAX(users.last_seen_at, excluded.last_seen_at)`)
   .bind(id, timestamp, timestamp).run();

  const access = await entitlement(env, id);
  const admin = isAdmin(env, id);
  const games = await catalogWithLikes(env,id);
  return json({ ok: true, hasSubscription: access.tier > 0, tier: access.tier, isAdmin: admin, ownTelegramId: String(id), profile: {firstName:profile.firstName,lastName:profile.lastName,username:profile.username}, demoFullAccess: demoFullAccess(env), expiresAt: access.expiresAt, games, plans, paymentsEnabled: !admin && paymentsEnabled(env) }, 200, {
   'Set-Cookie': await cookie(env, id),
  });
 } catch {
  // Never log initData, user IDs, SQL parameters, cookies or credentials.
  console.error('Auth request failed');
  return json({ ok: false, error: 'AUTH_UNAVAILABLE' }, 503);
 }
};
