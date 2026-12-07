import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { idParamSchema } from '../validators';

const adminRoutes = Router();

adminRoutes.use(authMiddleware, accountMiddleware, roleMiddleware(Role.ADMIN));

adminRoutes.get('/dashboard', adminController.dashboard);
adminRoutes.get('/bets', adminController.findAllBets);
adminRoutes.get(
  '/bets/:id',
  validateMiddleware({ params: idParamSchema }),
  adminController.findBetById
);
adminRoutes.get('/transactions', adminController.findAllTransactions);
adminRoutes.get('/logs', adminController.findLogs);

export { adminRoutes };
