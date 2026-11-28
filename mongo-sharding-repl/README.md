# Шардирование и репликация MongoDB

Выполните команды из каталога `mongo-sharding-repl`.

```sh
docker compose up -d
docker compose ps -a
docker compose logs mongo-init
```

`mongo-init` инициализирует `configRS` на `configSrv:27019` и две группы репликации шардов.

| Группа | Узлы на порту `27018` |
| --- | --- |
| `shard1` | `shard1-1`, `shard1-2`, `shard1-3` |
| `shard2` | `shard2-1`, `shard2-2`, `shard2-3` |

Скрипт ждёт выборов primary и готовности secondary в каждой группе. Через `mongos:27017` он добавляет оба шарда, шардирует `somedb.helloDoc` по `{ _id: "hashed" }` и заполняет её 1000 документами. Успешный запуск `mongo-init` виден как `Exited (0)`.

```sh
curl -fsS http://localhost:8080/
docker compose exec -T shard1-1 mongosh --port 27018 --quiet --eval 'rs.status().members.map(({name, stateStr}) => ({name, stateStr}))'
docker compose exec -T shard2-1 mongosh --port 27018 --quiet --eval 'rs.status().members.map(({name, stateStr}) => ({name, stateStr}))'
```

На чистом стенде API показывает 1000 документов суммарно, ненулевой счётчик в каждом шарде и по три узла в `shard_members_count`. В результате `rs.status()` у каждой группы должен быть один `PRIMARY` и два `SECONDARY`. Если текущий PRIMARY становится недоступен, один из узлов `SECONDARY` может занять его место.
