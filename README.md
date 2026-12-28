# Telegram Games Club

## Быстрый просмотр без Telegram и платежей

В корне проекта на Node.js 22.20+ выполните `npm run preview`, откройте `http://127.0.0.1:8788`. Переключатель «Локальный тест доступа» имитирует отсутствие подписки и уровни 1, 2, 3. Preview не использует Telegram, Cloudflare D1 или реальные платежи; существует только в `scripts/`, вне публикуемого `public/`. Для проверки логики выполните `npm run test:auth`.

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

## Локальная регистрация и миграция

Для локальной разработки с тестовыми данными выполните `npm ci`, затем `npx wrangler d1 execute tma-games-db --local --file=./schema.sql` и `npm run dev`. Регрессионные тесты авторизации: `npm run test:auth` (Node.js 22.20+). Тесты работают с локальной памятью SQLite и не выполняют платежи.

Для существующей production-базы отдельно согласуйте и примените `migrations/0001_users.sql` и `migrations/0002_subscription_tiers.sql` до публикации. Миграции добавляют таблицы `users`, `subscription_orders`, `tier_payments`, сохраняя прежние платёжные данные. До применения новый `/api/auth` вернёт безопасную ошибку 503. Не запускайте удалённую миграцию или деплой без согласования.

Новые подписки: 300, 600, 1000 Telegram Stars за 30 дней, уровень включает предыдущие. Только после отдельного согласования задайте серверное окружение `PAYMENTS_ENABLED=true`; без него создание счета и подтверждение новой оплаты блокируются. Переход на другой тариф доступен после завершения действующей подписки; старая покупка 100 Stars сохраняется как уровень 1 до истечения срока. Отменённый неоплаченный счёт блокирует создание нового до 15 минут; после подтверждённого checkout резерв может удерживаться до суток. Реальный платёжный цикл пока не проверен.

## Игры
Копируйте HTML5 или WebGL-билд целиком в public/games/<id>/ и добавьте запись в серверный каталог `functions/utils/games.ts`, указав `enabled`, `access` (`free` или `premium`), `level` (1–3), звуки и описание. Каталог возвращается из `/api/auth`. Три бесплатные игры доступны после авторизации; Premium требует достаточного уровня действующей подписки. Для логопедического MVP цель — до 5 МБ на игру. Общий UI-движок не содержит закрытых заданий: задания хранятся внутри защищённых каталогов игр. Используйте относительные пути. Pages ограничивает размер одного файла 25 MiB; крупные Unity .data/.wasm необходимо уменьшить или изменить упаковку. Не размещайте копии игровых файлов вне /games/. Не исключайте этот маршрут из Functions. Не включайте публичное кеширование. Не используйте service worker для обхода защиты. Unity Decompression Fallback выключите при нативном Brotli/Gzip.

## Проверки после деплоя
- Прямой запрос к /games/sound-hunt/index.html без cookie: 403. Проверьте также вложенные JS, WASM, data, URL с percent-encoding и прямые ссылки Premium-игр.
- Поддельный initData: 401. Неверный webhook secret: 403.
- Оплата (только после согласования): 300/600/1000 XTR, доступ после доставки webhook; повтор того же charge_id не продлевает срок.
- Новые пользователи: одна запись `users` на Telegram ID, повторный вход обновляет `last_seen_at`. Три бесплатные игры работают без подписки после входа.
- Истёкшая подписка: Premium-игра отвечает 403 даже при действительной пользовательской cookie; бесплатная остаётся доступной.
- Проверьте Brotli/Gzip заголовки и фактическую загрузку Unity в Telegram Android/iOS/Desktop.

## Решения и ограничения
Telegram subscription_expiration_date — источник истины вместо локального прибавления 30 дней; это предотвращает расхождение при задержке и повторной доставке. SQL trigger атомарно применяет уникальный платёж. chat_member не является событием отмены Stars-подписки; универсального bot_subscription_updated не предполагаем. is_canceled зарезервирован, не отражает отмену в Telegram автоматически. Доступ определяется сроком, а не флагом отмены. Возвраты и административное управление подписками требуют отдельного процесса. Пользовательская cookie живёт не более часа независимо от подписки; Premium проверяется сервером при каждом запросе файла. Для долгой игровой сессии может потребоваться возврат в каталог. Клиенты, блокирующие сторонние cookies, могут не поддерживать этот подход. Авторизованный клиент может сохранить скачанные файлы: это контроль доступа, не DRM. Не проверено на реальном аккаунте Telegram/Cloudflare. D1 ID и секреты необходимо задать владельцу. Для публичного запуска проверьте актуальные лимиты и правила платформ.
