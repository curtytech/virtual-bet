import { Router } from 'express';
import { eventController } from '../controllers/event.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  createEventSchema,
  idParamSchema,
  updateEventSchema,
  updateEventStatusSchema,
} from '../validators';

const eventRoutes = Router();

eventRoutes.get('/', eventController.findAll);
eventRoutes.get(
  '/:id',
  validateMiddleware({ params: idParamSchema }),
  eventController.findById
);

eventRoutes.post(
  '/',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ body: createEventSchema }),
  eventController.create
);

eventRoutes.patch(
  '/:id',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: updateEventSchema }),
  eventController.update
);

eventRoutes.patch(
  '/:id/status',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: updateEventStatusSchema }),
  eventController.changeStatus
);

eventRoutes.post(
  '/:id/cancel',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema }),
  eventController.cancel
);

eventRoutes.delete(
  '/:id',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema }),
  eventController.remove
);

export { eventRoutes };
