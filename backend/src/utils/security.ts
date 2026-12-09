import crypto from 'crypto';
import { env } from '../config/env';
import { Role } from '../enums';
import { AppError } from '../errors/AppError';

export interface JwtPayload {
  sub: number;
  role: Role;
  sid: number;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}

const SCRYPT_PREFIX = 'scrypt$';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored) {
    return false;
  }

  if (stored.startsWith(SCRYPT_PREFIX)) {
    const parts = stored.split('$');
    if (parts.length !== 3) {
      return false;
    }
    const [, salt, storedHashHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(storedHashHex, 'hex');
    if (derived.length !== storedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, storedBuf);
  }

  // Compatibilidade com registros antigos sem hash no banco
  const a = Buffer.from(password, 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function parseExpiresInToSeconds(raw: string): number {
  const trimmed = raw.trim();
  const match = /^(\d+)\s*([smhd])?$/i.exec(trimmed);
  if (!match) {
    return 3600;
  }
  const value = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  switch (unit) {
    case 'm':
      return value * 60;
    case 'h':
      return value * 3600;
    case 'd':
      return value * 86400;
    default:
      return value;
  }
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signJwt(params: {
  sub: number;
  role: Role;
  sid: number;
}): { token: string; expiresAt: Date } {
  const nowSec = Math.floor(Date.now() / 1000);
  const ttlSec = parseExpiresInToSeconds(env.jwtExpiresIn);
  const expSec = nowSec + ttlSec;

  const header = { alg: 'HS256', typ: 'JWT' };
  const payload: JwtPayload = {
    sub: params.sub,
    role: params.role,
    sid: params.sid,
    iss: env.jwtIssuer,
    aud: env.jwtAudience,
    iat: nowSec,
    exp: expSec,
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const data = `${encodedHeader}.${encodedPayload}`;

  const signature = base64UrlEncode(
    crypto.createHmac('sha256', env.jwtSecret).update(data).digest()
  );

  return {
    token: `${data}.${signature}`,
    expiresAt: new Date(expSec * 1000),
  };
}

export function verifyJwt(token: string): JwtPayload {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new AppError('Token inválido.', 401, 'INVALID_TOKEN');
  }

  const [encodedHeader, encodedPayload, encodedSig] = parts;
  const data = `${encodedHeader}.${encodedPayload}`;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', env.jwtSecret).update(data).digest()
  );

  const sigBuf = Buffer.from(encodedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    throw new AppError('Token inválido.', 401, 'INVALID_TOKEN');
  }

  let payload: JwtPayload;
  try {
    payload = JSON.parse(base64UrlDecode(encodedPayload)) as JwtPayload;
  } catch {
    throw new AppError('Token inválido.', 401, 'INVALID_TOKEN');
  }

  if (payload.iss !== env.jwtIssuer || payload.aud !== env.jwtAudience) {
    throw new AppError('Token inválido.', 401, 'INVALID_TOKEN');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new AppError('Token expirado.', 401, 'EXPIRED_TOKEN');
  }

  if (typeof payload.sub !== 'number' || typeof payload.sid !== 'number') {
    throw new AppError('Token inválido.', 401, 'INVALID_TOKEN');
  }

  return payload;
}
