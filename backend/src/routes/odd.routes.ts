import { Router } from 'express';
import { oddController } from '../controllers/odd.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  createOddSchema,
  idParamSchema,
  updateOddSchema,
  updateOddStatusSchema,
} from '../validators';

const oddRoutes = Router();

oddRoutes.get(
  '/events/:id/odds',
  validateMiddleware({ params: idParamSchema }),
  oddController.findByEventId
);

oddRoutes.get(
  '/odds/:id',
  validateMiddleware({ params: idParamSchema }),
  oddController.findById
);

oddRoutes.post(
  '/events/:id/odds',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: createOddSchema }),
  oddController.create
);

oddRoutes.patch(
  '/odds/:id',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: updateOddSchema }),
  oddController.update
);

oddRoutes.patch(
  '/odds/:id/status',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: updateOddStatusSchema }),
  oddController.changeStatus
);

oddRoutes.delete(
  '/odds/:id',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema }),
  oddController.remove
);

export { oddRoutes };
