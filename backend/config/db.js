import mongoose from 'mongoose';

const globalForMongoose = globalThis;

/**
 * Connect to MongoDB using MONGO_URI, caching the active connection across serverless invocations.
 */
export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const uri = process.env.MONGO_URI || (!isProd ? 'mongodb://127.0.0.1:27017/shoekart' : '');

  if (!uri) {
    throw new Error('MONGO_URI environment variable is required in production.');
  }

  if (!globalForMongoose.__shoekartDbPromise) {
    globalForMongoose.__shoekartDbPromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000 })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn.connection;
      })
      .catch((err) => {
        globalForMongoose.__shoekartDbPromise = null;
        throw err;
      });
  }

  return globalForMongoose.__shoekartDbPromise;
}
