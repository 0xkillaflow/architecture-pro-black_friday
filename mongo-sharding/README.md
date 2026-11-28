# Шардирование MongoDB

Выполните команды из каталога `mongo-sharding`.

```sh
docker compose up -d
docker compose ps -a
docker compose logs mongo-init
```

Сервис `mongo-init` инициализирует `configRS` на `configSrv:27019` и две одноузловые группы `shard1` и `shard2` на порту `27018`. Через `mongos:27017` скрипт добавляет оба шарда, включает шардирование для `somedb` и задаёт ключ `{ _id: "hashed" }` для пустой коллекции `helloDoc`. Затем скрипт добавляет 1000 документов. На чистом стенде обе части коллекции получают данные сразу.

В `docker compose ps -a` у `mongo-init` ожидается `Exited (0)`. После этого нужн проверить общий счётчик и распределение по шардам.

```sh
curl -fsS http://localhost:8080/
docker compose exec -T mongos mongosh --quiet --eval 'db.getSiblingDB("somedb").helloDoc.getShardDistribution()'
```

В корневом JSON у `helloDoc` должно быть 1000 документов суммарно и ненулевой счётчик для каждого шарда. В `shard_members_count` ожидается по одному узлу на шард.
