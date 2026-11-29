const replicaCount = Number(process.env.SHARD_REPLICAS);

function connect(host, direct = false) {
  return new Mongo(
    `mongodb://${host}/?directConnection=${direct}&serverSelectionTimeoutMS=2000`
  ).getDB("admin");
}

function waitFor(description, check) {
  const deadline = Date.now() + 120000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const result = check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    sleep(1000);
  }
  throw new Error(`Не дождались ${description}. ${lastError ?? ""}`);
}

function initReplicaSet(name, hosts, configServer = false) {
  const connections = hosts.map((host) => waitFor(host, () => connect(host, true)));
  const admin = connections[0];
  try {
    admin.runCommand({ replSetGetStatus: 1 });
  } catch (error) {
    if (error.codeName !== "NotYetInitialized") throw error;

    const config = {
      _id: name,
      members: hosts.map((host, index) => ({ _id: index, host })),
    };
    if (configServer) config.configsvr = true;
    admin.runCommand({ replSetInitiate: config });
  }

  waitFor(name, () => {
    const members = admin.runCommand({ replSetGetStatus: 1 }).members;
    return members.some((member) => member.stateStr === "PRIMARY") &&
      members.filter((member) => ["PRIMARY", "SECONDARY"].includes(member.stateStr)).length === hosts.length;
  });
}

initReplicaSet("configRS", ["configSrv:27019"], true);

const shards = ["shard1", "shard2"].map((name) => ({
  name,
  hosts: replicaCount === 1
    ? [`${name}:27018`]
    : Array.from({ length: replicaCount }, (_, index) => `${name}-${index + 1}:27018`),
}));
for (const { name, hosts } of shards) {
  initReplicaSet(name, hosts);
}

const admin = waitFor("mongos", () => {
  const connection = connect("mongos:27017");
  connection.runCommand({ listShards: 1 });
  return connection;
});
const registeredShards = admin.runCommand({ listShards: 1 }).shards;
for (const { name, hosts } of shards) {
  if (!registeredShards.some((shard) => shard._id === name)) {
    admin.runCommand({ addShard: `${name}/${hosts.join(",")}`, name });
  }
}

admin.runCommand({ enableSharding: "somedb" });
admin.runCommand({ shardCollection: "somedb.helloDoc", key: { _id: "hashed" } });

const collection = admin.getSiblingDB("somedb").helloDoc;
collection.bulkWrite(Array.from({ length: 1000 }, (_, age) => ({
  updateOne: {
    filter: { _id: `seed-${age}` },
    update: { $setOnInsert: { age, name: `ly${age}` } },
    upsert: true,
  },
})));
print(`В somedb.helloDoc ${collection.countDocuments()} документов`);
