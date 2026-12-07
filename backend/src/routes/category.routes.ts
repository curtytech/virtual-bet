import { Router } from 'express';
import { categoryController } from '../controllers/category.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  createCategorySchema,
  idParamSchema,
  updateCategorySchema,
} from '../validators';

const categoryRoutes = Router();

categoryRoutes.get('/', categoryController.findAll);
categoryRoutes.get(
  '/:id',
  validateMiddleware({ params: idParamSchema }),
  categoryController.findById
);

categoryRoutes.post(
  '/',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ body: createCategorySchema }),
  categoryController.create
);

categoryRoutes.patch(
  '/:id',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: updateCategorySchema }),
  categoryController.update
);

categoryRoutes.delete(
  '/:id',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema }),
  categoryController.remove
);

export { categoryRoutes };
