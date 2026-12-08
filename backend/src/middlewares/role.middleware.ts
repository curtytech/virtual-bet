import { NextFunction, Request, Response } from 'express';
import { Role } from '../enums';
import { AppError } from '../errors/AppError';

export function roleMiddleware(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(
        new AppError('Usuário não autenticado.', 401, 'INVALID_TOKEN')
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'Você não possui permissão para acessar este recurso.',
          403,
          'ACCESS_DENIED'
        )
      );
    }

    next();
  };
}
