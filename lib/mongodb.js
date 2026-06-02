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

// Track whether we've ensured indexes for this process so we only do it once.
let _indexesEnsured = false;

async function ensureIndexes(db) {
  try {
    await Promise.all([
      db.collection('users').createIndex({ email: 1 }, { unique: true }),
      db.collection('users').createIndex({ id: 1 }, { unique: true }),
      db.collection('users').createIndex({ role: 1 }),
      db.collection('users').createIndex({ groupId: 1 }),
      db.collection('videos').createIndex({ id: 1 }, { unique: true }),
      db.collection('videos').createIndex({ uploaderId: 1, createdAt: -1 }),
      db.collection('videos').createIndex({ fileHash: 1 }),
      db.collection('videos').createIndex({ isShowcase: 1, status: 1, createdAt: -1 }),
      db.collection('groups').createIndex({ id: 1 }, { unique: true }),
      db.collection('groups').createIndex({ code: 1 }, { unique: true }),
      db.collection('messages').createIndex({ threadId: 1, createdAt: 1 }),
      db.collection('messages').createIndex({ recipientId: 1, readAt: 1 }),
      db.collection('messages').createIndex({ senderId: 1 }),
      db.collection('xp_events').createIndex({ userId: 1, createdAt: -1 }),
      db.collection('xp_events').createIndex({ videoId: 1 }),
      db.collection('form_submissions').createIndex({ type: 1, createdAt: -1 }),
      db.collection('site_content').createIndex({ type: 1 }, { unique: true }),
      db.collection('password_reset_tokens').createIndex({ token: 1 }, { unique: true }),
      db.collection('password_reset_tokens').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    _indexesEnsured = true;
  } catch (e) {
    // Index creation failures are non-fatal; just log.
    console.error('Index ensure error (non-fatal):', e?.message);
  }
}

export async function getDb() {
  const c = await clientPromise;
  const db = c.db(dbName);
  if (!_indexesEnsured) {
    // Fire and forget; first request might race but that is fine.
    ensureIndexes(db);
  }
  return db;
}
