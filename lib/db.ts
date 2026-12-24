import mongoose from "mongoose";

/**
 * One Mongoose connection per server instance, cached on `global` so
 * serverless cold starts / dev hot reloads don't open a new pool each time.
 * Auth.js reuses this same client (see auth.ts), so there is a single pool.
 */
type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

declare global {
  var __mongoose: Cache | undefined;
}

const cache: Cache = (global.__mongoose ??= { conn: null, promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set (see .env.example)");
  cache.promise ??= mongoose.connect(uri, {
    bufferCommands: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
    // Index builds on every cold start are wasteful in production; run
    // `npm run db:indexes` once per deploy instead (scripts/sync-indexes.ts).
    autoIndex: process.env.NODE_ENV !== "production",
  });
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null; // allow a retry on the next request
    throw err;
  }
  return cache.conn;
}

/** The underlying MongoClient (shared with the Auth.js adapter). */
export async function getMongoClient() {
  const m = await connectDB();
  return m.connection.getClient();
}
