import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  idParamSchema,
  updatePasswordSchema,
  updateProfileSchema,
  updateUserStatusSchema,
} from '../validators';

const userRoutes = Router();

userRoutes.use(authMiddleware, accountMiddleware);

userRoutes.get('/me', userController.findMe);
userRoutes.patch(
  '/me',
  validateMiddleware({ body: updateProfileSchema }),
  userController.updateMe
);
userRoutes.patch(
  '/me/password',
  validateMiddleware({ body: updatePasswordSchema }),
  userController.updatePassword
);

userRoutes.get('/', roleMiddleware(Role.ADMIN), userController.findAll);
userRoutes.get(
  '/:id',
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema }),
  userController.findById
);
userRoutes.patch(
  '/:id/status',
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: updateUserStatusSchema }),
  userController.changeStatus
);

export { userRoutes };
