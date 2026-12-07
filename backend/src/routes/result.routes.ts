import { Router } from 'express';
import { resultController } from '../controllers/result.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { createResultSchema, idParamSchema } from '../validators';

const resultRoutes = Router();

resultRoutes.get(
  '/events/:id/result',
  validateMiddleware({ params: idParamSchema }),
  resultController.findByEventId
);

resultRoutes.post(
  '/events/:id/result',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: createResultSchema }),
  resultController.create
);

export { resultRoutes };
