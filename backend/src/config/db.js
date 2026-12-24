/**
 * MongoDB connection helper.
 *
 * Wraps mongoose.connect with readable lifecycle logs ("Database connected",
 * "Database disconnected", errors) and keeps credentials out of the logs.
 */
const mongoose = require('mongoose');
const env = require('./env');
const logger = require('../utils/logger');

// Make queries strict (ignore unknown fields) instead of silently dropping them.
mongoose.set('strictQuery', true);

// Mongoose connection listeners only need to be registered once per process.
let listenersAttached = false;

/**
 * Builds a credential-free label for a MongoDB URI so logs never print the
 * database password (e.g. "cluster0.xxxx.mongodb.net/creatorbook").
 */
function describeTarget(uri) {
  try {
    const parsed = new URL(uri);
    const dbName = parsed.pathname.replace(/^\//, '') || '(default db)';
    return `${parsed.hostname}/${dbName}`;
  } catch {
    return 'configured MongoDB';
  }
}

/** Registers readable logs for every connection state change. */
function attachListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    logger.ok(`Database connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('reconnected', () => {
    logger.ok(`Database reconnected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('Database disconnected');
  });

  mongoose.connection.on('error', (error) => {
    logger.error(`Database connection error: ${error.message}`);
  });
}

/**
 * Connects Mongoose to MongoDB (Atlas or local) and waits until the
 * connection is ready. Throws on failure so the server can stop early.
 */
async function connectDB(uri = env.mongoUri) {
  attachListeners();
  logger.info(`Connecting to database: ${describeTarget(uri)}`);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    return mongoose.connection;
  } catch (error) {
    logger.error(`Could not connect to database: ${error.message}`);
    throw error;
  }
}

/** Closes the MongoDB connection cleanly. */
async function disconnectDB() {
  await mongoose.disconnect();
  logger.info('Database connection closed');
}

module.exports = { connectDB, disconnectDB };
