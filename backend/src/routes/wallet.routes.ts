import { Router } from 'express';
import { walletController } from '../controllers/wallet.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { idParamSchema } from '../validators';

const walletRoutes = Router();

walletRoutes.use(authMiddleware, accountMiddleware, roleMiddleware(Role.USER));

walletRoutes.get('/', walletController.findMe);
walletRoutes.get('/transactions', walletController.findTransactions);
walletRoutes.get(
  '/transactions/:id',
  validateMiddleware({ params: idParamSchema }),
  walletController.findTransactionById
);

export { walletRoutes };
