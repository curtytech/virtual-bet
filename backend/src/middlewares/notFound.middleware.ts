import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

export function notFoundMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  next(
    new AppError(
      `Rota não encontrada: ${req.method} ${req.originalUrl}`,
      404,
      'NOT_FOUND'
    )
  );
}
