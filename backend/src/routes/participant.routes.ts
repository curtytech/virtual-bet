import { Router } from 'express';
import { participantController } from '../controllers/participant.controller';
import { Role } from '../enums';
import { accountMiddleware } from '../middlewares/account.middleware';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleMiddleware } from '../middlewares/role.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  createParticipantSchema,
  idParamSchema,
  updateParticipantSchema,
} from '../validators';

const participantRoutes = Router();

participantRoutes.get('/', participantController.findAll);
participantRoutes.get(
  '/:id',
  validateMiddleware({ params: idParamSchema }),
  participantController.findById
);

participantRoutes.post(
  '/',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ body: createParticipantSchema }),
  participantController.create
);

participantRoutes.patch(
  '/:id',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema, body: updateParticipantSchema }),
  participantController.update
);

participantRoutes.delete(
  '/:id',
  authMiddleware,
  accountMiddleware,
  roleMiddleware(Role.ADMIN),
  validateMiddleware({ params: idParamSchema }),
  participantController.remove
);

export { participantRoutes };
