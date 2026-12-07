import { Router } from 'express';
import { sendSuccess } from '../utils/httpResponse';

const healthRoutes = Router();

healthRoutes.get('/health', (_req, res) => {
  return sendSuccess(
    res,
    { status: 'ok', timestamp: new Date().toISOString() },
    'API operacional.'
  );
});

export { healthRoutes };
