import { Router } from 'express';
import { betController } from '../controllers/bet.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { betRateLimit } from '../middlewares/rateLimit.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { createBetSchema, idParamSchema } from '../validators';

const betRoutes = Router();

betRoutes.use(authMiddleware, accountMiddleware, roleMiddleware(Role.USER));

betRoutes.post(
  '/',
  betRateLimit,
  validateMiddleware({ body: createBetSchema }),
  betController.create
);
betRoutes.get('/', betController.findAll);
betRoutes.get(
  '/:id',
  validateMiddleware({ params: idParamSchema }),
  betController.findById
);

export { betRoutes };
