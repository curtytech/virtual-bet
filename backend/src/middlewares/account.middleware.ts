import { NextFunction, Request, Response } from 'express';
import { UserStatus } from '../enums';
import { AppError } from '../errors/AppError';

export function accountMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    return next(new AppError('Usuário não autenticado.', 401, 'INVALID_TOKEN'));
  }

  if (req.user.status === UserStatus.BLOCKED) {
    return next(
      new AppError('Conta bloqueada. Operação não permitida.', 403, 'ACCOUNT_BLOCKED')
    );
  }

  if (req.user.status !== UserStatus.ACTIVE) {
    return next(
      new AppError('Conta inativa. Operação não permitida.', 403, 'ACCESS_DENIED')
    );
  }

  next();
}
