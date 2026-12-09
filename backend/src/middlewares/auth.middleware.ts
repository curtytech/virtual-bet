import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { getSupabaseClient, isSupabaseEnabled } from '../database/supabase';
import { Role, UserStatus } from '../enums';
import { AppError } from '../errors/AppError';
import { verifyJwt } from '../utils/security';

function normalizeRole(value: string | null | undefined): Role {
  return String(value ?? '').toUpperCase() === Role.ADMIN
    ? Role.ADMIN
    : Role.USER;
}

function normalizeUserStatus(value: string | null | undefined): UserStatus {
  const upper = String(value ?? '').toUpperCase();
  if (upper === UserStatus.BLOCKED) return UserStatus.BLOCKED;
  if (upper === UserStatus.INACTIVE) return UserStatus.INACTIVE;
  return UserStatus.ACTIVE;
}

async function authenticateWithSupabase(
  token: string,
  req: Request
): Promise<void> {
  const payload = verifyJwt(token);
  const supabase = getSupabaseClient();

  const { data: session, error: sessionError } = await supabase
    .from('sessoes')
    .select('id, usuario_id, expira_em, revogado_em')
    .eq('id', payload.sid)
    .eq('usuario_id', payload.sub)
    .maybeSingle();

  if (sessionError) {
    throw new AppError(
      'Erro ao validar sessão no banco de dados.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }

  if (!session || session.revogado_em !== null) {
    throw new AppError('Sessão inválida ou revogada.', 401, 'INVALID_TOKEN');
  }

  const expiraEmStr = String(session.expira_em);
  const expiraEm = new Date(
    expiraEmStr.endsWith('Z') || expiraEmStr.includes('+')
      ? expiraEmStr
      : `${expiraEmStr}Z`
  );
  if (Number.isNaN(expiraEm.getTime()) || expiraEm.getTime() <= Date.now()) {
    throw new AppError('Token expirado.', 401, 'EXPIRED_TOKEN');
  }

  const { data: user, error: userError } = await supabase
    .from('usuarios')
    .select('id, role, status')
    .eq('id', payload.sub)
    .maybeSingle();

  if (userError) {
    throw new AppError(
      'Erro ao validar usuário no banco de dados.',
      500,
      'INTERNAL_SERVER_ERROR'
    );
  }

  if (!user) {
    throw new AppError('Usuário da sessão não encontrado.', 401, 'INVALID_TOKEN');
  }

  req.user = {
    id: Number(user.id),
    role: normalizeRole(user.role),
    status: normalizeUserStatus(user.status),
    sessionId: String(session.id),
  };
}

/**
 * Middleware de autenticação.
 * - Quando Supabase está configurado (fora de NODE_ENV=test), valida JWT HS256 real
 *   + sessão ativa na tabela `sessoes` + status atual na tabela `usuarios`.
 * - Em modo mock/testes automatizados, aceita tokens mockados para a suíte Vitest.
 */
export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.header('authorization');

  if (isSupabaseEnabled()) {
    if (!authHeader?.startsWith('Bearer ')) {
      return next(
        new AppError('Autenticação ausente ou inválida.', 401, 'INVALID_TOKEN')
      );
    }

    const token = authHeader.slice(7).trim();
    void authenticateWithSupabase(token, req)
      .then(() => next())
      .catch((err) => next(err));
    return;
  }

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
