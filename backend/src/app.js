/**
 * Express application setup.
 *
 * Order matters here:
 *   1. Security + CORS + compression middleware
 *   2. Body parsers (JSON / urlencoded)
 *   3. Request logging (morgan) - disabled in quiet environments
 *   4. Root + /health info routes
 *   5. All API routes under /api/v1
 *   6. 404 handler + centralized error handler (must be last)
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const mongoose = require('mongoose');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');
const { isCloudinaryConfigured } = require('./services/cloudinary.service');

const app = express();

// Don't advertise the framework in response headers.
app.disable('x-powered-by');

// Behind a reverse proxy (Render, Railway, Nginx, etc.) trust one proxy hop
// so rate limiting and logs see the real client IP.
if (env.isProduction) {
  app.set('trust proxy', 1);
}

// Security headers. User media is served from Cloudinary, so the API does not
// need to relax cross-origin resource policy for local files.
app.use(helmet());

// CORS_ORIGIN can be "*" or a comma-separated list of allowed origins.
const origins =
  env.corsOrigin === '*'
    ? '*'
    : env.corsOrigin
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

app.use(
  cors({
    origin: origins,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// Gzip responses to keep mobile payloads small.
app.use(compression());

// Razorpay webhook HMAC validation requires the exact request bytes. Preserve
// them only for the webhook endpoint before Express parses the JSON body.
app.use(
  express.json({
    limit: '1mb',
    verify(req, _res, buffer) {
      if (req.path === '/api/v1/payments/razorpay/webhook') {
        req.rawBody = Buffer.from(buffer);
      }
    },
  }),
);
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// HTTP request log line per request in development, combined format in production.
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

// Root endpoint: quick way to confirm the API process is running.
app.get('/', (_req, res) => {
  res.json({
    name: 'CreatorBook API',
    version: '1.0.0',
    status: 'ok',
    docs: '/api/v1',
    health: '/health',
  });
});

// Health check used by uptime monitors and the mobile apps to verify the
// server is live, MongoDB is connected and uploads are configured.
app.get('/health', (_req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    success: true,
    status: 'ok',
    database: states[mongoose.connection.readyState] || 'unknown',
    cloudinary: isCloudinaryConfigured() ? 'configured' : 'not-configured',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// All versioned API endpoints (auth, creator, catalog, uploads, etc.).
app.use('/api/v1', routes);

// Unknown routes -> 404, then every thrown error flows through errorHandler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
