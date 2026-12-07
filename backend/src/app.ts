import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorMiddleware } from './middlewares/error.middleware';
import { loggerMiddleware } from './middlewares/logger.middleware';
import { notFoundMiddleware } from './middlewares/notFound.middleware';
import { globalRateLimit } from './middlewares/rateLimit.middleware';
import { requestIdMiddleware } from './middlewares/requestId.middleware';
import { apiV1Router } from './routes';

const app = express();

// Ordem definida na documentação (Seção 09 - BE05)
app.use(requestIdMiddleware);
app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
  })
);
app.use(globalRateLimit);
app.use(express.json({ limit: '100kb' }));
app.use(loggerMiddleware);

// Documentação Swagger/OpenAPI (BE14)
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/docs.json', (_req, res) => res.json(swaggerSpec));

// Rotas da API v1 (BE06)
app.use('/api/v1', apiV1Router);

// Tratamento de 404 e erros globais
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export { app };
