import { Router } from 'express';
import { env } from '../config/env';
import { checkDatabaseConnection } from '../database/pool';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/httpResponse';

const healthRoutes = Router();

healthRoutes.get(
  '/health',
  asyncHandler(async (_req, res) => {
    let database: 'connected' | 'not_configured' | 'error' = 'not_configured';

    if (env.databaseUrl && env.nodeEnv !== 'test') {
      try {
        const ok = await checkDatabaseConnection();
        database = ok ? 'connected' : 'not_configured';
      } catch {
        database = 'error';
      }
    }

    return sendSuccess(
      res,
      {
        status: 'ok',
        database,
        timestamp: new Date().toISOString(),
      },
      'API operacional.'
    );
  })
);

export { healthRoutes };
