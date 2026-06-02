import { MongoClient } from 'mongodb';

const uri = process.env.MONGO_URL;
const dbName = process.env.DB_NAME || 'mome_db';

let client;
let clientPromise;

if (!global._mongoClientPromise) {
  client = new MongoClient(uri);
  global._mongoClientPromise = client.connect();
}
clientPromise = global._mongoClientPromise;

async function ensureIndexes(db) {
  if (global._indexesEnsured) return;
  global._indexesEnsured = true;
  const safe = async (fn) => { try { await fn(); } catch { /* index conflicts are non-fatal */ } };
  await Promise.all([
    safe(() => db.collection('users').createIndex({ email: 1 }, { unique: true })),
    safe(() => db.collection('users').createIndex({ id: 1 }, { unique: true })),
    safe(() => db.collection('users').createIndex({ role: 1 })),
    safe(() => db.collection('users').createIndex({ groupId: 1 })),
    safe(() => db.collection('videos').createIndex({ id: 1 }, { unique: true })),
    safe(() => db.collection('videos').createIndex({ uploaderId: 1, createdAt: -1 })),
    safe(() => db.collection('videos').createIndex({ fileHash: 1 })),
    safe(() => db.collection('videos').createIndex({ isShowcase: 1, status: 1, createdAt: -1 })),
    safe(() => db.collection('groups').createIndex({ id: 1 }, { unique: true })),
    safe(() => db.collection('groups').createIndex({ code: 1 })),
    safe(() => db.collection('messages').createIndex({ threadId: 1, createdAt: 1 })),
    safe(() => db.collection('messages').createIndex({ recipientId: 1, readAt: 1 })),
    safe(() => db.collection('messages').createIndex({ senderId: 1 })),
    safe(() => db.collection('xp_events').createIndex({ userId: 1, createdAt: -1 })),
    safe(() => db.collection('xp_events').createIndex({ videoId: 1 })),
    safe(() => db.collection('form_submissions').createIndex({ type: 1, createdAt: -1 })),
    safe(() => db.collection('site_content').createIndex({ type: 1 })),
    safe(() => db.collection('password_reset_tokens').createIndex({ token: 1 }, { unique: true })),
    safe(() => db.collection('password_reset_tokens').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })),
  ]);
}

export async function getDb() {
  const c = await clientPromise;
  const db = c.db(dbName);
  if (!global._indexesEnsured) ensureIndexes(db);
  return db;
}
