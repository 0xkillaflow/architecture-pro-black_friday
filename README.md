# «Мобильный мир» - стенд MongoDB

Для запуска нужны Docker с Compose v2, минимум 2 CPU и 4 ГБ ОЗУ. Образ API `kazhem/pymongo_api:1.0.0` доступен для `linux/amd64`.

## Запуск итогового стенда

Выполните команды из корня репозитория.

```sh
cd sharding-repl-cache
docker compose up -d
docker compose ps -a
docker compose logs mongo-init
```

`mongo-init` запускает группы репликации, подключает два шарда к `mongos`, шардирует коллекцию `somedb.helloDoc` и добавляет 1000 тестовых документов. После успешной настройки `mongo-init` завершается с кодом 0, а Compose запускает API. При повторной инициализации тестовые документы с теми же идентификаторами сохраняются в одном экземпляре.

Откройте главную страницу API в браузере или выполните `curl -fsS http://localhost:8080/`. [Главная страница API](http://localhost:8080/)

- `mongo_topology_type: "Sharded"` и `mongo_is_mongos: true`.
- `collections.helloDoc.documents_count` - общее число документов, на чистом стенде 1000.
- `collections.helloDoc.documents_by_shard` - сколько документов лежит на каждом шарде.
- `shards` - адреса узлов каждого шарда. В `shard_members_count` ожидается по 3 узла на шард.
- `cache_enabled: true` - кеширование включено.

[Документация API](http://localhost:8080/docs). Дополнительные команды для проверки MongoDB и Redis есть в [README итогового стенда](sharding-repl-cache/README.md).

Остановить стенд с сохранением данных можно командой `docker compose down`.

## Остальные материалы

- [Шардирование](mongo-sharding/README.md).
- [Шардирование и репликация](mongo-sharding-repl/README.md).
- [Пять схем в draw.io](architecture.drawio). Для удобства оформил все одним документом с пятью вкладками, на последней вкладке показана итоговая архитектура с API Gateway, Consul и CDN. Эти три компонента спроектированы на схемах, локальный стенд разворачивает API, MongoDB и Redis.
- [Архитектурный документ по заданиям 7-10](ARCHITECTURE.md).

Все три стенда используют порт `8080`. Перед переключением остановите текущий стенд командой `docker compose down` в его директории. Каталоги стендов используют общий скрипт инициализации из `scripts` и файл приложения из `api_app`.
