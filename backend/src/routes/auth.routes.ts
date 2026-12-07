import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { loginSchema, registerSchema } from '../validators';

const authRoutes = Router();

authRoutes.post(
  '/register',
  validateMiddleware({ body: registerSchema }),
  authController.register
);

authRoutes.post(
  '/login',
  validateMiddleware({ body: loginSchema }),
  authController.login
);

authRoutes.post('/logout', authMiddleware, authController.logout);

export { authRoutes };
