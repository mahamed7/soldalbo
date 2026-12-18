const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const { globalLimiter } = require('./middleware/rateLimits');
const { serve: serveImage } = require('./services/storage/database.storage');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.use((req, res, next) => {
    req.id = crypto.randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
  });

  // S-7
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const allowAll = env.corsOrigins.includes('*');
  if (env.isProd && allowAll) {
    console.warn('CORS_ORIGINS is * in production; set an allow-list.');
  }
  // Smaller answers on slow mobile networks.
  app.use(compression());
  app.use(cors({ origin: allowAll ? true : env.corsOrigins }));
  app.use(
    express.json({
      limit: '100kb',
      // Webhook signatures cover the exact bytes that were sent.
      verify: (req, _res, buf) => {
        if (req.originalUrl.startsWith('/api/v1/webhooks/')) req.rawBody = buf;
      },
    }),
  );

  if (!env.isTest) {
    // Request lines only: no bodies, no headers, so tokens and passwords never reach logs.
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  app.use(
    '/uploads',
    express.static(path.resolve(env.UPLOAD_DIR), {
      maxAge: '7d',
      index: false,
      dotfiles: 'deny',
    }),
  );

  app.get('/uploads/:name', serveImage);

  app.use('/api/v1', globalLimiter, routes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
