# Canada Hookah — QR-система для кальянной

Веб-приложение для кальянной: на каждом кальяне висит QR-код. Гость сканирует его и видит свою сессию (кальян, микс, крепость), может позвать мастера, оставить чаевые, посмотреть рецепт. Мастер в панели `/master` ведёт сессии, справочник ингредиентов и моделей кальянов, смотрит аналитику и печатает QR-коды. Есть голосовой ввод заказа через OpenAI.

Рабочий адрес: **https://www.canadahookha.ru** (и `canadahookha.ru`).

---

## ⚠️ Самое важное (прочитать до любых действий)

1. **Распечатанные QR-коды ведут на `https://www.canadahookha.ru/qr/<id устройства>`.** Значит:
   - **домен `canadahookha.ru` должен продолжать указывать на приложение.** Иначе все распечатанные коды перестанут работать;
   - **при переезде базу нужно перенести дампом, а не создавать заново**: `id` устройств (таблица `Device`) зашиты в QR-коды.
2. **Никогда не запускайте на рабочей базе** `npm run seed` и адрес `/api/setup?secret=...` (действие по умолчанию `reset`). Оба **удаляют все устройства и сессии** и создают новые QR с новыми `id`, а все распечатанные коды станут нерабочими. Безопасно только `/api/setup?secret=...&action=rename` (переименовывает устройства в «QR 1…N»). Если этот адрес не нужен, оставьте `SETUP_SECRET` пустым, и он будет отключён.
3. **Приложение должно работать в одном экземпляре.** Живые обновления в панели мастера (SSE) идут через память процесса: два экземпляра (pm2 cluster, несколько реплик) не будут видеть события друг друга.
4. **При каждом запуске** (`npm start`) приложение:
   - синхронизирует схему БД командой `prisma db push --accept-data-loss`. Если поменять `prisma/schema.prisma` (удалить поле или таблицу), **данные в них удалятся без вопросов**. Меняйте схему осторожно и делайте бэкап перед обновлением;
   - удаляет завершённые (неактивные) сессии гостей. Это задумано так.
5. **OpenAI не работает с российских IP.** Если сервер в России, голосовой ввод и разбор заказа работать не будут (нужен сервер за рубежом или прокси). Всё остальное работает и без ключа OpenAI.
6. **Картинки моделей кальянов лежат в Cloudinary** (аккаунт `dbklwzbms` прежнего владельца, ссылки хранятся в БД). Если картинки переедут на другой хостинг, добавьте его домен в `images.remotePatterns` в `next.config.ts` и обновите ссылки в таблице `HookahModel`.

---

## Технологии

- **Next.js 16** (App Router): и сайт, и API в одном приложении; React 19, Tailwind 4, framer-motion
- **PostgreSQL** + **Prisma 6**
- **OpenAI**: `whisper-1` (распознавание речи), `gpt-4o-mini` (разбор заказа)
- Живые обновления: Server-Sent Events (`/api/events`)

## Структура

```
src/app/page.tsx              — главная
src/app/qr/[id]/              — страница гостя (на неё ведёт QR-код)
src/app/master/               — панель мастера (защищена паролем)
  login/  print/  analytics/  ingredients/  [id]/
src/app/api/                  — API (сессии, устройства, ингредиенты, AI, SSE, вход)
src/proxy.ts                  — проверка входа для /master/*
prisma/schema.prisma          — схема БД
prisma/seedModels.ts          — заполнение справочника моделей кальянов
prisma/seed.ts                — ⚠️ пересоздаёт все QR (только для новой пустой базы)
```

---

## Требования

| Что | Версия / объём |
|---|---|
| Node.js | **22 LTS** (минимум 20.9: этого требует Next.js 16) |
| PostgreSQL | 14 или новее (рабочая база сейчас на **18**) |
| Память | в работе ~200–400 МБ; **сборка** (`npm run build`) до ~1 ГБ. На сервере с 1–2 ГБ включите swap |
| Диск | ~1,5 ГБ (зависимости и сборка) + база (сейчас десятки МБ) |
| Прочее | nginx (или другой прокси) с HTTPS, доступ к DNS домена |

---

## Переменные окружения

Файл `.env` в корне проекта (образец: `.env.example`).

| Переменная | Обязательна | Описание |
|---|---|---|
| `DATABASE_URL` | да | `postgresql://hookha:password@localhost:5432/hookha` |
| `MASTER_PASSWORD` | да | пароль для входа мастера на `/master/login` |
| `MASTER_SECRET` | да | длинная случайная строка (`openssl rand -hex 32`). Её значение кладётся в cookie после входа. Если сменить, все мастера разлогинятся |
| `SETUP_SECRET` | нет | защищает служебный `/api/setup` (см. «Самое важное», п. 2). Пусто — адрес отключён |
| `OPENAI_API_KEY` | нет | ключ OpenAI (платный, на аккаунт нового владельца). Без него не работает только голосовой ввод |
| `NEXT_PUBLIC_SITE_URL` | нет | адрес, который печатается в QR-кодах, по умолчанию `https://www.canadahookha.ru`. **Читается при сборке**: после изменения пересоберите |
| `PORT` | нет | порт приложения, по умолчанию `3000` |

После входа мастер остаётся авторизованным 30 дней.

---

## Деплой на свой сервер

Схема: nginx (HTTPS) → приложение на `127.0.0.1:3000` → PostgreSQL на том же сервере.

### 1. База данных

```bash
sudo -u postgres psql -c "CREATE USER hookha WITH PASSWORD 'надёжный_пароль';"
sudo -u postgres psql -c "CREATE DATABASE hookha OWNER hookha;"
```

Затем **загрузите дамп рабочей базы** (раздел «Перенос базы»). Пустую базу создавайте только для полностью нового запуска (раздел «Новая пустая база»).

### 2. Приложение

```bash
git clone https://github.com/blackcoffee531/hookhaqr.git /opt/hookhaqr
cd /opt/hookhaqr
cp .env.example .env && nano .env            # заполнить
npm ci
npm run build

npm i -g pm2
pm2 start "npx prisma migrate deploy && npm start" --name hookha
pm2 save && pm2 startup                      # автозапуск после перезагрузки
pm2 install pm2-logrotate                    # ротация логов

curl -I http://127.0.0.1:3000/               # → 200
```

Команда запуска такая же, как была на Railway: `prisma migrate deploy` применяет миграции из `prisma/migrations`, а `npm start` досинхронизирует схему, чистит старые сессии и запускает Next.js.

### 3. nginx

`/etc/nginx/sites-available/hookha`:

```nginx
server {
    listen 80;
    server_name canadahookha.ru www.canadahookha.ru;

    # Живые обновления панели мастера (SSE): без буферизации и с долгим таймаутом
    location /api/events {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 1h;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 25m;    # голосовые записи для распознавания
    }
}
```

```bash
ln -s /etc/nginx/sites-available/hookha /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d canadahookha.ru -d www.canadahookha.ru
```

### 4. Переключение домена

1. Заранее (за сутки) уменьшите TTL DNS-записей `canadahookha.ru` и `www` до 300 секунд.
2. Сделайте финальный дамп со старого сервера и загрузите его (см. ниже).
3. Поменяйте A-записи `canadahookha.ru` и `www.canadahookha.ru` на IP нового сервера.
4. После обновления DNS выпустите сертификат (`certbot`, см. выше) и проверьте: распечатанный QR открывается, вход мастера работает, новая сессия появляется в панели сама, без обновления страницы.

---

## Перенос базы со старого сервера (Railway)

На Railway в проекте «Кальянная QR» **две** базы. Приложение подключено к сервису **`Postgres`**, а `Postgres-YJjS` — лишняя копия. Перед переносом убедитесь, какую выгружаете (сравните количество записей в `Device` и `Session`).

```bash
# pg_dump должен быть версии 18 (как исходный сервер), иначе откажется выгружать
pg_dump -Fc --no-owner --no-acl "$OLD_DATABASE_URL" -f hookha.dump

pg_restore --no-owner --role=hookha -d "postgresql://hookha:пароль@localhost:5432/hookha" hookha.dump
```

Внешний адрес базы на Railway: сервис Postgres → Settings → Networking → TCP Proxy (появится переменная `DATABASE_PUBLIC_URL`).

### Новая пустая база (только для нового запуска)

```bash
npx prisma migrate deploy && npx prisma db push   # создать схему
npm run seed           # ⚠️ создаёт 30 новых QR-кодов (удаляет старые!)
npm run seed:models    # справочник моделей кальянов
```

После этого QR-коды заново печатаются на странице `/master/print`.

---

## Резервные копии

Ежедневная копия в 3:00 с хранением 14 дней (`crontab -e` от пользователя `postgres`):

```cron
0 3 * * * pg_dump -Fc hookha > /var/backups/hookha/hookha-$(date +\%F).dump && find /var/backups/hookha -name '*.dump' -mtime +14 -delete
```

Желательно также копировать бэкапы за пределы сервера. Восстановление:
`pg_restore --clean --no-owner -d hookha /var/backups/hookha/hookha-ГГГГ-ММ-ДД.dump`

---

## Обновление версии

```bash
cd /opt/hookhaqr
pg_dump -Fc hookha > ~/hookha-before-update.dump   # бэкап: старт синхронизирует схему с удалением данных
git pull
npm ci
npm run build
pm2 restart hookha
```

---

## Частые проблемы

| Симптом | Причина и решение |
|---|---|
| Новые сессии и вызовы мастера появляются в панели только после обновления страницы | nginx буферизует SSE: проверьте блок `location /api/events` (`proxy_buffering off`) |
| Голосовой ввод: «OPENAI_API_KEY не настроен» | не задан ключ в `.env` → `pm2 restart hookha` |
| Голосовой ввод: ошибка 403 / `unsupported_country` | OpenAI блокирует IP сервера (Россия): нужен зарубежный сервер или прокси |
| Не отображаются картинки кальянов | картинка не с `res.cloudinary.com`: добавьте домен в `next.config.ts` → `images.remotePatterns`, пересоберите |
| QR-код открывает «не найдено» | такого устройства нет в БД (база не перенесена или QR пересоздавались): восстановите из бэкапа |
| Всех мастеров разлогинило | сменился `MASTER_SECRET` |
| Сборка падает с `JavaScript heap out of memory` / процесс убит | не хватает памяти: включите swap или соберите с `NODE_OPTIONS=--max-old-space-size=1536` |

---

## Разработка (локально)

```bash
cp .env.example .env     # указать локальную БД
npm install
npx prisma migrate deploy && npx prisma db push
npm run seed && npm run seed:models
npm run dev              # http://localhost:3000
```
