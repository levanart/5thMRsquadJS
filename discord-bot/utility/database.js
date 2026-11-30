import { MongoClient } from 'mongodb';

const connections = new Map();

export async function getCollection(uri, name = 'mainstats') {
  if (!uri) throw new Error('DBLINK is not configured');
  if (!connections.has(uri)) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
    const pending = client.connect().catch(async (error) => {
      connections.delete(uri);
      await client.close().catch(() => {});
      throw error;
    });
    connections.set(uri, pending);
  }
  const client = await connections.get(uri);
  return client.db(process.env.DB_NAME || 'SquadJS').collection(name);
}

export async function closeDatabases() {
  const current = [...connections.values()];
  connections.clear();
  await Promise.allSettled(
    current.map(async (pending) => (await pending).close()),
  );
}
