/**
 * Server entry point (npm start / npm run dev).
 *
 * Connects to MongoDB, starts the Express server and logs a clear startup
 * summary (server live URL, database status, Cloudinary status), then shuts
 * down cleanly on SIGINT/SIGTERM.
 */
const app = require('./app');
const env = require('./config/env');
const logger = require('./utils/logger');
const { connectDB, disconnectDB } = require('./config/db');
const { isCloudinaryConfigured } = require('./services/cloudinary.service');

/**
 * Starts the backend:
 *   1. Connects to MongoDB (logs "Database connected" once ready).
 *   2. Listens for HTTP traffic and prints the live URL + config summary.
 *   3. Shuts down cleanly on Ctrl+C / SIGTERM.
 */
async function start() {
  try {
    logger.divider();
    logger.info(`Starting CreatorBook API (${env.nodeEnv})...`);

    // Step 1: database connection. Throws if Atlas/local MongoDB is unreachable.
    await connectDB();

    // Step 2: start the HTTP server.
    const server = app.listen(env.port, () => {
      logger.divider();
      logger.ok(`Server live at http://localhost:${env.port}`);
      logger.info(`Health check : http://localhost:${env.port}/health`);
      logger.info(`API base     : http://localhost:${env.port}/api/v1`);

      // Tell the developer right away whether uploads can work.
      if (isCloudinaryConfigured()) {
        logger.ok(`Cloudinary configured (folder: ${env.cloudinary.folder}) — image & video uploads enabled`);
      } else {
        logger.warn(
          'Cloudinary NOT configured — image/video uploads will return 503. Fill CLOUDINARY_* keys in backend/.env.',
        );
      }
      logger.divider();
    });

    // Friendly message if the port is already taken.
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${env.port} is already in use. Stop the other process or change PORT in backend/.env.`);
      } else {
        logger.error(`Server error: ${error.message}`);
      }
      process.exit(1);
    });

    // Step 3: graceful shutdown for Ctrl+C and hosting platforms.
    const shutdown = async (signal) => {
      logger.info(`${signal} received — shutting down server...`);
      server.close(async () => {
        await disconnectDB();
        logger.ok('Server stopped. Goodbye!');
        process.exit(0);
      });
      // Safety net: force exit if connections refuse to close.
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

start();
