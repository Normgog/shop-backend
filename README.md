# Shop Backend

REST API интернет-магазина. Вариант 2.

Стек: JavaScript, NestJS, TypeORM, PostgreSQL, Redis.

## Запуск через Docker Compose

Собрать и запустить backend вместе с PostgreSQL:

```bash
docker compose up --build
```

Сервисы:

- `app` — NestJS, доступен на `http://localhost:3000`;
- `postgres` — PostgreSQL 17, доступен на `localhost:5432`.

Проверка:

```text
http://localhost:3000/api/health
```

Ожидаемый ответ:

```json
{ "status": "ok" }
```

Остановить контейнеры:

```bash
docker compose down
```

Остановить и удалить данные PostgreSQL:

```bash
docker compose down -v
```

Переменные окружения описаны в `.env.example`. Для локальных переопределений
можно скопировать его в `.env`. Без `.env` используются значения по умолчанию
из `docker-compose.yml`.
