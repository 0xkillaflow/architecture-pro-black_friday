# Шардирование, репликация и Redis

Выполните команды из каталога `sharding-repl-cache`.

```sh
docker compose up -d
docker compose ps -a
docker compose logs mongo-init
```

Скрипт автоматически настраивает [две группы репликации](../mongo-sharding-repl/README.md), подключает шарды к `mongos` и заполняет `somedb.helloDoc` тестовыми данными. Успешный запуск `mongo-init` виден как `Exited (0)`. API подключается к Redis по `redis://redis:6379`.

## Проверка MongoDB

```sh
curl -fsS http://localhost:8080/
curl -fsS http://localhost:8080/helloDoc/count
docker compose exec -T mongos mongosh --quiet --eval 'db.getSiblingDB("somedb").helloDoc.getShardDistribution()'
```

На чистом стенде ожидается 1000 документов суммарно, данные на обоих шардах, по три узла в каждой группе и `cache_enabled: true`.

## Проверка Redis

На свежем стенде или спустя 60 секунд после заполнения кеша сравните время первого и повторных запросов.

```sh
for i in 1 2 3; do
  curl -fsS -o /dev/null -w "Запрос $i: %{time_total} с\n" http://localhost:8080/helloDoc/users
done
docker compose exec -T redis redis-cli INFO stats | grep -E '^keyspace_(hits|misses):'
```

Первый запрос заполняет кеш. Второй и третий запросы должны укладываться в 0,1 секунды на локальном стенде, а счётчик попаданий `keyspace_hits` должен вырасти. Кеш для списка пользователей действует 60 секунд.

Остановить стенд с сохранением данных можно командой `docker compose down`.
