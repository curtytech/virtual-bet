import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { ErrorResponse } from '../utils/httpResponse';

export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): Response {
  const requestId = req.requestId ?? 'unknown';

  if (err instanceof AppError) {
    const payload: ErrorResponse = {
      success: false,
      error: err.errorCode,
      message: err.message,
      requestId,
      ...(err.details !== undefined ? { details: err.details } : {}),
    };
    return res.status(err.statusCode).json(payload);
  }

  console.error(`[ERROR] [${requestId}]`, err);

  const payload: ErrorResponse = {
    success: false,
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Erro interno do servidor.',
    requestId,
  };
  return res.status(500).json(payload);
}
