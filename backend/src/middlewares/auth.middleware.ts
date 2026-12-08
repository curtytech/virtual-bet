import { NextFunction, Request, Response } from 'express';
import { Role, UserStatus } from '../enums';
import { AppError } from '../errors/AppError';
import { env } from '../config/env';

/**
 * Middleware de autenticação.
 * NOTA: Enquanto BE03 (JWT + Sessões) não é integrado, aceita tokens mockados
 * gerados pelo AuthService mock (`mock-jwt-<userId>-<role>`) ou headers de teste
 * em ambiente de desenvolvimento (`x-mock-user-id` e `x-mock-role`).
 */
export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.header('authorization');

  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const match = /^mock-jwt-(\d+)-(USER|ADMIN)-(ACTIVE|BLOCKED|INACTIVE)$/.exec(
      token
    );
    if (match) {
      req.user = {
        id: Number(match[1]),
        role: match[2] as Role,
        status: match[3] as UserStatus,
        sessionId: `mock-session-${match[1]}`,
      };
      return next();
    }

    if (token === 'expired') {
      return next(new AppError('Token expirado.', 401, 'EXPIRED_TOKEN'));
    }

    return next(new AppError('Token inválido.', 401, 'INVALID_TOKEN'));
  }

  if (env.nodeEnv === 'development' && req.header('x-mock-user-id')) {
    const id = Number(req.header('x-mock-user-id'));
    const roleHeader = req.header('x-mock-role');
    const role = roleHeader === Role.ADMIN ? Role.ADMIN : Role.USER;
    const statusHeader = req.header('x-mock-status');
    const status =
      statusHeader === UserStatus.BLOCKED
        ? UserStatus.BLOCKED
        : UserStatus.ACTIVE;

    req.user = {
      id: Number.isFinite(id) && id > 0 ? id : 2,
      role,
      status,
      sessionId: `mock-session-${id || 2}`,
    };
    return next();
  }

  return next(
    new AppError('Autenticação ausente ou inválida.', 401, 'INVALID_TOKEN')
  );
}
