# Shop Backend

REST API интернет-магазина. Учебный проект, вариант 2.

Стек:

- JavaScript + Babel;
- NestJS;
- PostgreSQL 17;
- TypeORM;
- Redis;
- Docker / Docker Compose.

## Что уже реализовано

- регистрация и вход с хешированием паролей через bcrypt;
- JWT и ролевой доступ (`customer` / `admin`);
- каталог товаров с поиском, фильтрами, сортировкой и пагинацией на уровне SQL;
- CRUD товаров для администратора;
- каскадное удаление товара из корзин;
- корзина пользователя: добавление, изменение и удаление позиций;
- проверка остатков товара при работе с корзиной;
- применение промокода `SAVE10` и расчёт скидки;
- миграции TypeORM;
- seed с администратором, промокодом `SAVE10` и тестовыми товарами;
- Redis-кэш каталога с TTL и инвалидацией после изменения товаров;
- облачный Redis Upstash через TCP/TLS, с проверенным кешированием и инвалидацией;
- каталог из шести товаров фронтенда с фотографиями в Cloudinary;
- повторяемая загрузка фотографий и обновление ссылок через seed;
- подключение к облачной PostgreSQL Neon с TLS и необязательным пулером для API;
- Swagger UI и OpenAPI с описанием всех маршрутов, DTO, ответов и JWT;
- CORS для запросов с фронтенда.

Отдельный фронтенд подключён к API: каталог, аккаунт и серверная корзина.
API использует Neon, Upstash Redis и изображения Cloudinary.
Публичный деплой бэкенда — следующий этап.

## Требования

Для запуска через Docker достаточно Docker Desktop с Docker Compose.

Для локальной разработки нужны:

```text
Node.js 26.x
npm 11.x
```

## Быстрый запуск через Docker

1. Создайте `.env` из шаблона.

PowerShell:

```powershell
Copy-Item .env.example .env
```

Bash:

```bash
cp .env.example .env
```

2. Соберите и запустите сервисы:

```bash
docker compose up -d --build
```

3. Проверьте API:

```text
GET http://localhost:3000/api/health
```

Ожидаемый ответ:

```json
{ "status": "ok" }
```

4. Заполните базу тестовыми данными:

```bash
docker compose exec app node dist/database/seeds/seed.js
```

Миграции запускаются автоматически при старте контейнера `app`.

После изменения кода пересоберите и пересоздайте контейнер приложения,
чтобы гарантированно запустить новый образ:

```bash
docker compose up -d --build --force-recreate app
```

Если порт `3000` занят, укажите другой порт:

PowerShell:

```powershell
$env:PORT = "3100"
docker compose up -d --build
```

Bash:

```bash
PORT=3100 docker compose up -d --build
```

Приложение будет доступно на `http://localhost:3100`.

Остановить контейнеры:

```bash
docker compose down
```

Остановить контейнеры и удалить данные PostgreSQL и Redis:

```bash
docker compose down -v
```

## Локальная разработка

1. Установите зависимости:

```bash
npm install
```

2. Создайте `.env` и при необходимости измените значения:

```powershell
Copy-Item .env.example .env
```

3. Запустите PostgreSQL и Redis:

```bash
docker compose up -d postgres redis
```

4. Примените миграции и seed:

```bash
npm run migration:run
npm run seed
```

5. Запустите сервер с перезагрузкой:

```bash
npm run start:dev
```

Для запуска без Docker-инфраструктуры используйте `npm run build && npm start`.
PostgreSQL и Redis обязательны для приложения и seed. Миграциям достаточно
PostgreSQL. Загрузка фотографий в Cloudinary выполняется отдельно.

## Переменные окружения

Все значения перечислены в `.env.example`.

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `NODE_ENV` | `development` | Режим приложения |
| `PORT` | `3000` | Порт приложения и публикуемый порт Docker |
| `POSTGRES_HOST` | `localhost` | Хост PostgreSQL |
| `POSTGRES_PORT` | `5432` | Порт PostgreSQL |
| `POSTGRES_USER` | `shop` | Пользователь PostgreSQL |
| `POSTGRES_PASSWORD` | `shop_password` | Пароль PostgreSQL |
| `POSTGRES_DB` | `shop_db` | Имя базы данных |
| `DATABASE_URL` | пусто | Прямое подключение Neon для API, миграций и seed |
| `DATABASE_URL_POOLED` | пусто | Необязательное pooled-подключение для API; при наличии имеет приоритет над `DATABASE_URL` |
| `REDIS_HOST` | `localhost` | Хост Redis |
| `REDIS_PORT` | `6379` | Порт Redis |
| `REDIS_URL` | пусто | URL Redis (`redis://` или `rediss://`); имеет приоритет над хостом и портом |
| `CACHE_TTL_SECONDS` | `90` | Время хранения страницы каталога в Redis, в секундах |
| `JWT_SECRET` | `change_me` | Секрет подписи JWT |
| `JWT_EXPIRES_IN` | `1d` | Время жизни JWT |
| `ADMIN_EMAIL` | `admin@example.com` | Email администратора для seed |
| `ADMIN_PASSWORD` | `admin12345` | Пароль администратора для seed |
| `CLOUDINARY_CLOUD_NAME` | пусто | Имя облака Cloudinary для изображений товаров |
| `CLOUDINARY_API_KEY` | пусто | API-ключ Cloudinary для загрузки изображений |
| `CLOUDINARY_API_SECRET` | пусто | Секрет Cloudinary; хранится только в локальном `.env` или переменных окружения |

Перед публичным деплоем обязательно замените `JWT_SECRET`, `POSTGRES_PASSWORD`
и `ADMIN_PASSWORD`. Файл `.env` не должен попадать в Git.

## Облачная база Neon

Для текущего проекта достаточно одной прямой строки Neon в локальном `.env`.
Не включайте пароли или настоящие строки подключения в README и коммиты:

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@DIRECT_HOST/DATABASE?sslmode=require&channel_binding=require
```

Эта строка используется API, миграциями и seed. Прямой хост не содержит
суффикс `-pooler`. Дополнительно можно задать `DATABASE_URL_POOLED`
с pooled-хостом той же базы и endpoint: тогда только API использует пулер.
Миграции, их откат, просмотр статуса и seed продолжают использовать прямую строку.

Соединения по URL используют TLS с проверкой сертификата и channel binding,
если он не отключён в URL. Параметры разбираются до передачи драйверу `pg`,
поэтому `sslmode=require` не может ослабить проверку сертификата. Соединение
ожидается до 10 секунд; размер пула TypeORM — 5 подключений.
`synchronize` остаётся выключенным: схема меняется миграциями.

В Docker настройки передаются сервису `app`. При запуске он применяет
миграции через прямое подключение и запускает API:

```bash
docker compose up -d --build
docker compose exec app node dist/database/seeds/seed.js
```

PostgreSQL из Compose остаётся доступным для локальной разработки, но
при заданных URL приложение использует Neon. Перенос существующих локальных
пользователей и корзин автоматически не выполняется. Seed создаёт
администратора, SAVE10 и шесть товаров в выбранной облачной базе.

Для возврата к локальной базе оставьте **обе** строки пустыми:

```dotenv
DATABASE_URL=
DATABASE_URL_POOLED=
```

После этого используются прежние `POSTGRES_HOST`, `POSTGRES_PORT`,
`POSTGRES_USER`, `POSTGRES_PASSWORD` и `POSTGRES_DB`. Пересоздайте контейнер
`app` после изменения настроек. Ключи Redis автоматически разделяются
по базе: локальный каталог и Neon не используют чужие кешированные страницы.
Прямое и pooled-подключения одной базы используют общий кеш.

Рекомендации Neon: [TypeORM](https://neon.com/docs/guides/typeorm),
[прямые и pooled-подключения](https://neon.com/docs/connect/connection-pooling).

### Соединение через сеть с высокой задержкой

Для подключений по URL `pg` использует отдельный TCP-сокет из
`src/config/postgres-socket.js`. На попытку соединения с каждым DNS-адресом
выделяется 1500 мс. Сохраняются автоматический перебор IPv4/IPv6,
общий лимит подключения 10 секунд и проверка TLS исходного имени сервера.
Локальные `POSTGRES_*`, глобальные сетевые настройки Node.js и Redis не меняются.

Это исправляет воспроизведённый случай `AggregateError [ETIMEDOUT]`:
в Docker IPv6 недоступен, а TCP-соединение через текущий сетевой маршрут
иногда занимает 600–850 мс. Стандартные 500 мс Node.js прерывали рабочие
IPv4-попытки, после чего перебор завершался ошибкой IPv6 `ENETUNREACH`.
Соединение не успевало перейти к авторизации и SQL. Исправление работает
с одной `DATABASE_URL`.

В парном диагностическом тесте одного DNS-набора: при 500 мс — 2 ошибки
из 24 подключений, при 1500 мс — 0 из 24. Медиана времени TCP-подключения
составила 960 и 589 мс соответственно. Общее отсутствие доступа к сети
по-прежнему ограничено тайм-аутом подключения; SQL-записи автоматически не повторяются.

Описание перебора адресов: [Node.js `socket.connect()`](https://nodejs.org/api/net.html#socketconnectoptions-connectlistener).

## Облачный Redis Upstash

Приложение поддерживает обычный Redis TCP-клиент. Дополнительный Upstash SDK
не требуется. В консоли Upstash создайте базу Redis и откройте
`Connect → TCP`, затем сохраните полную строку в локальном `.env`:

```dotenv
REDIS_URL=rediss://default:YOUR_TOKEN@YOUR_ENDPOINT:6379
```

`rediss://` включает TLS с проверкой сертификата. Для этой интеграции нужен
TCP URL; настройки REST API предназначены для другого способа подключения.
В URL должен быть токен с правами записи: кеш использует SET и удаление ключей.
Настоящий URL содержит пароль и хранится только в `.env` или окружении сервера.

При заданном `REDIS_URL` переменные `REDIS_HOST` и `REDIS_PORT` не участвуют
в подключении приложения. Значение `CACHE_TTL_SECONDS` остаётся 90 по умолчанию.
После изменения `.env` пересоздайте приложение:

```bash
docker compose up -d --force-recreate app
```

Для обновления исходного кода добавьте `--build`.
Локальный Redis из Compose сохранён для разработки; рабочий API с
`REDIS_URL` использует облако. В будущем на Render задайте ту же переменную
`REDIS_URL` в окружении сервиса. Доступ к Redis из локального Docker уже проверен.

Проверка облачного кеша выполняется существующими интеграционными тестами:

```bash
docker compose -f docker-compose.yml -f docker-compose.test.yml run --rm --no-deps --build app
```

Тесты используют выбранный `REDIS_URL`, проверяют TTL, попадание в кеш без
повторного SQL-чтения и инвалидацию после POST/PATCH/DELETE товаров.
Тестовые ключи и записи удаляются адресно, без очистки всего хранилища.
При переключении также проверено, что кешированный ответ появился
в Upstash, а соответствующий ключ отсутствует в локальном Redis.

Для локального Redis оставьте `REDIS_URL` пустым и пересоздайте `app`.
Настройка провайдера: [Upstash TCP/TLS](https://upstash.com/docs/redis/howto/connect-client),
[подключение из Render](https://upstash.com/docs/redis/quickstarts/render).

## API

Базовый префикс: `/api`.

### Swagger / OpenAPI

При стандартном порте `3000`:

- [Интерактивная документация Swagger UI](http://localhost:3000/api/docs).
- [Спецификация OpenAPI JSON](http://localhost:3000/api/docs-json).

Если задан другой `PORT`, измените порт в ссылках. После публикации на Render
эти же пути будут доступны на публичном адресе сервера; публичного деплоя
пока нет. Swagger использует текущий origin, поэтому адрес API не зафиксирован
на localhost.

В документации описаны все 14 операций: авторизация, каталог,
админские изменения товаров, корзина, SAVE10 и health. Указаны обязательные
поля, ограничения, query-параметры, UUID, структуры ответов и ошибки.

Как проверить защищённый запрос:

1. Выполните `POST /api/auth/register` с новым email или
   `POST /api/auth/login` с существующей учётной записью.
2. Скопируйте значение `access_token` из ответа.
3. Нажмите **Authorize**, вставьте только токен, без слова `Bearer`,
   и подтвердите авторизацию.
4. Откройте нужный маршрут, нажмите **Try it out**, заполните параметры
   и нажмите **Execute**.

Авторизация нужна для `/auth/me` и всех операций корзины. Для изменения
товаров дополнительно нужна роль `admin`; данные администратора для seed
задаются через локальные `ADMIN_EMAIL` и `ADMIN_PASSWORD`.
Токен в Swagger не сохраняется между перезагрузками страницы.

UUID в примере тела запроса — образец формата: используйте настоящий ID
из `GET /api/products`. В маршрутах `/cart/items/{id}` нужен ID позиции
корзины из `items[].id`.

### Служебные и auth

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| `GET` | `/health` | публичный | Проверка работоспособности |
| `POST` | `/auth/register` | публичный | Регистрация, роль `customer` |
| `POST` | `/auth/login` | публичный | Вход, возвращает JWT |
| `GET` | `/auth/me` | Bearer-токен | Данные из JWT |

Регистрация:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "firstName": "Иван"
  }'
```

Вход:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

Защищённые запросы принимают заголовок:

```text
Authorization: Bearer <access_token>
```

### Каталог товаров

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| `GET` | `/products` | публичный | Список товаров |
| `GET` | `/products/:id` | публичный | Один товар |
| `POST` | `/products` | `admin` | Создать товар |
| `PATCH` | `/products/:id` | `admin` | Изменить товар |
| `DELETE` | `/products/:id` | `admin` | Удалить товар |

Query-параметры `GET /products`:

| Параметр | Допустимые значения | По умолчанию |
|---|---|---|
| `page` | целое число от 1 | `1` |
| `limit` | целое число от 1 до 100 | `12` |
| `search` | подстрока в названии или описании, без учёта регистра | — |
| `min_price` | число от 0 | — |
| `max_price` | число от 0 | — |
| `min_rating` | число от 0 до 5 | — |
| `sort_by` | `price` или `title` | `created_at` |
| `order` | `asc` или `desc` | `asc` при `sort_by`, иначе `desc` |

Пример:

```text
GET /api/products?search=phone&min_price=10000&max_price=70000&min_rating=4.5&sort_by=price&order=asc&page=1&limit=12
```

Формат ответа:

```json
{
  "items": [],
  "meta": {
    "total_items": 0,
    "total_pages": 0,
    "current_page": 1,
    "limit": 12
  }
}
```

Создание товара под администратором:

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin_token>" \
  -d '{
    "title": "Новый товар",
    "description": "Описание товара",
    "price": 999.99,
    "rating": 4.5,
    "images": [
      "https://picsum.photos/seed/product-1/800/600",
      "https://picsum.photos/seed/product-2/800/600",
      "https://picsum.photos/seed/product-3/800/600"
    ],
    "stockQuantity": 10
  }'
```

Для товара обязательны минимум три изображения. `GET /products` не требует
токена. Маршруты изменения товаров возвращают `401` без токена и `403` для
пользователя с ролью `customer`.

### Кеширование каталога

Ответы `GET /api/products` сохраняются в Redis на `CACHE_TTL_SECONDS`
секунд (по умолчанию 90). Ключ учитывает страницу, размер страницы, поиск,
цену, рейтинг и сортировку. Порядок query-параметров не влияет на ключ;
явно переданные значения по умолчанию совпадают с пропущенными.

При попадании в кеш SQL-запрос не выполняется. По истечении TTL данные
снова читаются из PostgreSQL. Фильтрация и пагинация при этом остаются
на уровне БД. Ошибки валидации не кешируются.

После успешного `POST`, `PATCH` или `DELETE` товара переключается общая
версия кеша каталога: все ранее сохранённые страницы и фильтры сразу
перестают использоваться. Старые ключи удаляются самим Redis по TTL.
Это также защищает от записи устаревшего результата SQL-запроса,
который начался до изменения товара. Остальные данные Redis не затрагиваются.

Redis — обязательная зависимость: при его недоступности приложение
переподключается, а ошибки операций кеша не скрываются.

### Корзина и промокод

Все маршруты требуют JWT и работают только с корзиной текущего пользователя.

| Метод | Путь | Описание |
|---|---|---|
| `GET` | `/cart` | Корзина, позиции и суммы |
| `POST` | `/cart/items` | Добавить товар; повторное добавление увеличивает количество |
| `PATCH` | `/cart/items/:id` | Установить новое количество |
| `DELETE` | `/cart/items/:id` | Удалить позицию |
| `POST` | `/cart/apply-promo` | Проверить промокод и рассчитать скидку |

Добавление товара:

```bash
curl -X POST http://localhost:3000/api/cart/items \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <customer_token>" \
  -d '{"productId":"<product_id>","quantity":2}'
```

`quantity` необязателен, по умолчанию `1`. Если товар уже есть в корзине,
количество увеличивается. Сервер проверяет остаток `stock_quantity` и
возвращает `400`, если запрошено больше, чем есть на складе.

Ответ корзины:

```json
{
  "id": "uuid",
  "items": [
    {
      "id": "uuid",
      "productId": "uuid",
      "quantity": 2,
      "product": {
        "id": "uuid",
        "title": "Pulse Air Headphones",
        "price": 12990,
        "images": [
          "https://picsum.photos/seed/pulse-air-1/800/600",
          "https://picsum.photos/seed/pulse-air-2/800/600",
          "https://picsum.photos/seed/pulse-air-3/800/600"
        ],
        "stockQuantity": 24
      },
      "line_total": 25980
    }
  ],
  "total_quantity": 2,
  "subtotal": 25980,
  "total": 25980
}
```

Если корзины ещё нет, `GET /cart` возвращает `id: null` и пустой список.
Корзина создаётся при первом добавлении товара.

Применение промокода:

```bash
curl -X POST http://localhost:3000/api/cart/apply-promo \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <customer_token>" \
  -d '{"code":"SAVE10"}'
```

```json
{
  "cart": { "items": [], "subtotal": 48950, "total": 48950 },
  "promo": { "code": "SAVE10", "discount_percentage": 10 },
  "subtotal": 48950,
  "discount_amount": 4895,
  "total": 44055
}
```

Код промокода проверяется без учёта регистра. Неизвестный или выключенный
промокод возвращает `400`. Скидка рассчитывается на текущее содержимое
корзины, но не сохраняется в ней: каждый запрос `apply-promo` считает итог
заново. Позже это можно заменить хранением выбранного промокода в заказе.

Позицию другого пользователя нельзя изменить или удалить: сервер вернёт
`404`, потому что ищет её только внутри корзины текущего пользователя.

## Миграции

Скрипты собирают проект и запускают TypeORM CLI:

```bash
npm run migration:show
npm run migration:run
npm run migration:revert
```

Docker-контейнер `app` выполняет уже скомпилированные миграции при каждом
старте. TypeORM пропускает миграции, которые уже были применены.

## Seed

```bash
npm run seed
```

Скрипт идемпотентен: повторный запуск не создаёт дубликаты. Он создаёт:

- администратора с email и паролем из `ADMIN_EMAIL` / `ADMIN_PASSWORD`;
- промокод `SAVE10` со скидкой 10%;
- 6 товаров фронтенда с тремя различными Cloudinary-ссылками у каждого.

Если пользователь с email администратора уже существует, ему будет выдана
роль `admin`, но пароль не изменится.

Товары и их цены взяты из фронтенда `Normgog/Web-site`; цены выражены в USD,
как в исходном каталоге. Остаток 20 единиц — демонстрационное значение,
поскольку фронтенд не содержит числовых складских остатков.
Повторный seed обновляет изображения существующих товаров с таким же
названием, сохраняя их ID, цены, остатки и корзины. Если каталог меняется,
seed сбрасывает его кеш. Посторонние и старые демонстрационные товары
автоматически не удаляются.

## Изображения в Cloudinary

`src/database/seeds/product-media.json` содержит источники, авторство и
публичные HTTPS-ссылки на загруженные фотографии. `product-catalog.json`
связывает их с шестью товарами через исходные идентификаторы фронтенда.
В базе товар по-прежнему получает UUID.

Для запуска API и seed ключи Cloudinary не нужны: используются уже
опубликованные ссылки из репозитория. Ключи нужны только для проверки
подключения и загрузки новых фотографий. Запишите их в локальный `.env`:

```dotenv
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

С Node.js 26:

```bash
npm run media:check
npm run media:upload
```

Альтернатива через Docker в PowerShell, после установки зависимостей проекта:

```powershell
docker run --rm --mount "type=bind,source=$($PWD.Path),target=/app" -w /app node:26-alpine npm run media:check
docker run --rm --mount "type=bind,source=$($PWD.Path),target=/app" -w /app node:26-alpine npm run media:upload
```

`media:upload` загружает HTTPS-источники из манифеста. Публичные ID зависят
от товара и URL источника, `overwrite: false` позволяет повторить загрузку
без создания дубликатов и перезаписи существующих файлов. Манифест меняется
только после успешной загрузки всех изображений. Скрипты не выводят ключи.
После загрузки пересоберите приложение и запустите seed для обновления БД.

Фотографии служат иллюстрациями учебного каталога и не подтверждают
характеристики вымышленных товарных моделей. Источники и лицензии каждого
файла сохранены в `product-media.json`:

- Наушники: www.digitalpush.net, фотографии Sony WH-1000XM3, CC BY 4.0.
- Колонка: Trougnouf (CC BY 4.0), Freekhou5 и Gpkp (CC BY-SA 4.0), фотографии JBL Flip.
- Камера: Lpham96 (CC BY-SA 4.0), Dave Dugdale (CC BY-SA 2.0), фотографии Canon EOS 700D / Rebel T5i.
- Ноутбук, часы и планшет: демонстрационные наборы [DummyJSON](https://dummyjson.com/docs/products).

Для файлов Creative Commons ссылки на оригиналы и лицензии указаны рядом
с соответствующими Cloudinary-ссылками. При использовании фотографий
в интерфейсе нужно сохранять это авторство.

## Интеграционные проверки

Нужны запущенные PostgreSQL, Redis, приложение и выполненный seed.
Тесты создают временный товар и пользователя, затем удаляют их. Запускайте
их на локальной базе разработки. Остановите другие процессы, меняющие
каталог, на время проверки кеша.

Локально с Node.js 26 и настройками из `.env`:

```bash
npm run test:integration
```

Проверки параметров подключения и медиа без PostgreSQL, Redis и ключей
Cloudinary:

```bash
npm run test:unit
```

Интеграционные проверки подключаются к базе из тех же настроек, что и
приложение, поэтому работают и с локальной PostgreSQL, и с Neon.

`TEST_API_URL` задаёт адрес приложения (по умолчанию `http://localhost:3000`).
Например, в PowerShell для порта 3100:

```powershell
$env:TEST_API_URL = "http://localhost:3100"
npm run test:integration
```

Для проверки полностью через Docker после запуска сервисов и seed:

```bash
docker compose -f docker-compose.yml -f docker-compose.test.yml run --rm --no-deps --build app
```

Дополнительный Compose-файл собирает стадию `build` с dev-зависимостями (включая
OpenAPI validator), а работающий сервер использует минимальный runtime-образ.
Тестовый контейнер подключается к уже запущенному `app` и не публикует порты.

Проверяются реальные попадания в Redis без повторного чтения БД,
нормализация query-параметров, TTL, инвалидация после всех трёх операций
изменения товаров, одновременный запрос и сброс кеша, роли, корзина
и промокод. Дополнительно проверяются валидность OpenAPI, схемы JavaScript DTO,
JWT-защита маршрутов, ресурсы Swagger UI и реальные запросы по документации.
Тесты Redis не очищают всё хранилище.

## CORS

Сейчас приложение разрешает запросы с любых origin через `app.enableCors()`.
Перед публичным деплоем стоит ограничить список доменов фронтенда.
