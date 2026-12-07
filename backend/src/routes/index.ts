import { Router } from 'express';
import { adminRoutes } from './admin.routes';
import { authRoutes } from './auth.routes';
import { betRoutes } from './bet.routes';
import { categoryRoutes } from './category.routes';
import { eventRoutes } from './event.routes';
import { healthRoutes } from './health.routes';
import { oddRoutes } from './odd.routes';
import { participantRoutes } from './participant.routes';
import { resultRoutes } from './result.routes';
import { userRoutes } from './user.routes';
import { walletRoutes } from './wallet.routes';

const apiV1Router = Router();

apiV1Router.use(healthRoutes);
apiV1Router.use('/auth', authRoutes);
apiV1Router.use('/users', userRoutes);
apiV1Router.use('/categories', categoryRoutes);
apiV1Router.use('/participants', participantRoutes);
apiV1Router.use('/events', eventRoutes);
apiV1Router.use(oddRoutes);
apiV1Router.use('/wallet', walletRoutes);
apiV1Router.use('/bets', betRoutes);
apiV1Router.use(resultRoutes);
apiV1Router.use('/admin', adminRoutes);

export { apiV1Router };
