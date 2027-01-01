import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import type { Container } from './container';
import { createOpenApiDocument } from './docs/openapi';
import { errorHandler, notFoundHandler } from './middlewares/error-handler';
import { apiRoutes } from './routes';

export interface AppOptions {
  /** Allowed register/login attempts per IP address in 15 minutes. */
  authRateLimit?: number;
}

export function createApp(container: Container, { authRateLimit = 20 }: AppOptions = {}): Express {
  const app = express();

  // upgrade-insecure-requests would break Swagger UI over plain http in Safari.
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

  app.get('/health', (_req, res) => {
    const connected = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
    res.status(connected ? 200 : 503).json({
      status: connected ? 'ok' : 'unavailable',
      database: connected ? 'connected' : 'disconnected',
    });
  });

  const openApiDocument = createOpenApiDocument();
  app.get('/api-docs.json', (_req, res) => {
    res.json(openApiDocument);
  });
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use('/api/v1', apiRoutes(container, authRateLimit));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
