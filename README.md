# Telegram Games Club

## Развёртывание
Требуется Node.js, аккаунт Cloudflare и бот BotFather. Выполните в корне:

```sh
npm install
npx wrangler login
npx wrangler d1 create tma-games-db
```
Вставьте полученный database_id в wrangler.toml.

```sh
npx wrangler d1 execute tma-games-db --remote --file=./schema.sql
npx wrangler pages project create tma-games --production-branch main
npx wrangler pages secret put BOT_TOKEN --project-name tma-games
npx wrangler pages secret put WEBHOOK_SECRET --project-name tma-games
npx wrangler pages secret put APP_URL --project-name tma-games
npx wrangler pages secret put SUPPORT_CONTACT --project-name tma-games
npm run check
npm run deploy
```
APP_URL = https://tma-games.pages.dev (замените фактическим URL), SUPPORT_CONTACT = реальный контакт поддержки. WEBHOOK_SECRET — случайная строка из A-Z a-z 0-9 _ -, например `openssl rand -hex 32`. Не публикуйте секреты.

Зарегистрируйте webhook (Bash, переменные задайте локально):

```sh
curl -fsS -X POST "https://api.telegram.org/bot${BOT_TOKEN}/setWebhook" \
 --data-urlencode "url=${APP_URL}/api/webhook" \
 --data-urlencode "secret_token=${WEBHOOK_SECRET}" \
 --data-urlencode 'allowed_updates=["message","pre_checkout_query"]'
```
Настройте Main Mini App и кнопку меню через BotFather на APP_URL. Проверьте /start, /terms, /paysupport. Перед запуском утвердите условия и процедуру возврата Stars.

## Игры
Копируйте WebGL-билд целиком в public/games/<id>/ и добавьте запись в массив games в public/index.html. Используйте относительные пути. Pages ограничивает размер одного файла 25 MiB; крупные Unity .data/.wasm необходимо уменьшить или изменить упаковку. Не размещайте копии игровых файлов вне /games/. Не исключайте этот маршрут из Functions. Не включайте публичное кеширование. Не используйте service worker для обхода защиты. Unity Decompression Fallback выключите при нативном Brotli/Gzip.

## Проверки после деплоя
- Прямой запрос к /games/demo-game/index.html без cookie: 403. Проверьте также вложенные JS, WASM, data, URL с percent-encoding и /games/demo-game/.
- Поддельный initData: 401. Неверный webhook secret: 403.
- Оплата: 100 XTR, доступ после доставки webhook; повтор того же charge_id не продлевает срок.
- Истёкшая подписка: 403 даже при ранее выданной cookie.
- Проверьте Brotli/Gzip заголовки и фактическую загрузку Unity в Telegram Android/iOS/Desktop.

## Решения и ограничения
Telegram subscription_expiration_date — источник истины вместо локального прибавления 30 дней; это предотвращает расхождение при задержке и повторной доставке. SQL trigger атомарно применяет уникальный платёж. chat_member не является событием отмены Stars-подписки; универсального bot_subscription_updated не предполагаем. is_canceled зарезервирован, не отражает отмену в Telegram автоматически. Доступ определяется сроком, а не флагом отмены. Возвраты и административное управление подписками требуют отдельного процесса. Cookie живёт не более часа и срока подписки; для долгой игровой сессии потребуется возврат в каталог. Клиенты, блокирующие сторонние cookies, могут не поддерживать этот подход. Авторизованный клиент может сохранить скачанные файлы: это контроль доступа, не DRM. Не проверено на реальном аккаунте Telegram/Cloudflare. D1 ID и секреты необходимо задать владельцу. Для публичного запуска проверьте актуальные лимиты и правила платформ.
