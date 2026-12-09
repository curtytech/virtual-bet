import { Router } from 'express';
import { env } from '../config/env';
import { checkDatabaseConnection } from '../database/pool';
import { checkSupabaseConnection } from '../database/supabase';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/httpResponse';

const healthRoutes = Router();

healthRoutes.get(
  '/health',
  asyncHandler(async (_req, res) => {
    let database: 'connected' | 'not_configured' | 'error' = 'not_configured';

    if (env.nodeEnv !== 'test') {
      if (env.supabaseUrl && env.supabaseServiceRoleKey) {
        try {
          const ok = await checkSupabaseConnection();
          database = ok ? 'connected' : 'not_configured';
        } catch {
          database = 'error';
        }
      } else if (env.databaseUrl) {
        try {
          const ok = await checkDatabaseConnection();
          database = ok ? 'connected' : 'not_configured';
        } catch {
          database = 'error';
        }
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
