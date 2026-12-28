# AI tooling для Telegram Games Club

## Установка на Windows

Запусти в обычном PowerShell из корня проекта с доступом к GitHub, npm и PyPI. Нужны `uv`, Node.js 22.20+ и Git. Установка CLI Graphify выполняется для текущего пользователя, дизайн-навыки — в проекте для Codex. Скрипт не изменяет приложение, БД или платежи.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install-ai-tools.ps1
```

Если Graphify уже установлен, добавь `-SkipGraphify`; чтобы установить только Graphify, добавь `-SkipDesignSkills`. После завершения открой новый чат Codex в этом репозитории. Если терминал не видит `graphify`, выполни `uv tool update-shell` и перезапусти терминал/Codex.

## Набор навыков

Выбран под текущий стек и план проекта, без React/Next.js, Tailwind и сторонних платных сервисов.

| Навык | Назначение | Источник |
| --- | --- | --- |
| graphify | Граф исходников и архитектуры | [Graphify Labs](https://github.com/Graphify-Labs/graphify) |
| frontend-design | Визуальный дизайн и реализация веб-интерфейса | [Anthropic](https://github.com/anthropics/skills) |
| ui-ux-pro-max | Компоновка, дизайн-токены, мобильный UX, типографика | [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| web-design-guidelines | Аудит доступности и качества UI | [Vercel](https://github.com/vercel-labs/agent-skills) |
| game-ui-ux | Игровые экраны и навигация | [Gamedev Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) |
| create-game-assets | Графика и игровые обложки, единый стиль | [Gamedev Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) |
| game-feel | Отзывчивость, анимация механик | [Gamedev Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) |
| web-game-playtest | Проверка браузерных игр | [Gamedev Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) |

Каталог дизайна: https://open-design.ai/ru/skills/. Это каталог сторонних навыков, а не требование устанавливать все навыки или приложение OpenDesign. Проверяй лицензии и изменения upstream при обновлении. UI UX Pro Max использует Python для поиска по данным; если Python недоступен как команда, настрой его отдельно (например, управляемый Python через uv).

## Использование Graphify

В новом чате Codex запусти `$graphify .` для построения графа репозитория. Итоги: `graphify-out/graph.html`, `graphify-out/GRAPH_REPORT.md` и `graphify-out/graph.json`. Используй `$graphify . --update` для обновления. Проверяй вывод по исходникам, особенно для безопасности и авторизации.

Граф и локальные инструменты не коммитятся. `.graphifyignore` исключает типовые файлы секретов и тяжёлые сборки; перед индексацией убедись, что секреты отсутствуют и в обычных исходниках. Не включай облачный MCP или передачу графа на сторонний сервер без отдельного согласования. Локальный анализ кода не требует облачного подключения Graphify; анализ текстовых документов через AI может использовать модель агента.

## Первый запрос Codex после установки

> Прочитай AGENTS.md и docs/PROJECT.md. Построй локальный граф проекта через $graphify. Проведи аудит текущей архитектуры и регистрации пользователей Telegram. Сначала представь выявленные проблемы и план исправления, не меняй платежи и не деплой.

## Проверка

Проверь, что `graphify --help` исполняется и навыки отображаются в новом чате Codex. Для проектных навыков можно использовать `npx skills list -a codex`. Установка зависит от доступности внешних репозиториев и не гарантирована до успешного выполнения скрипта.
