import { Response } from 'express';

export interface SuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ErrorResponse {
  success: false;
  error: string;
  message: string;
  requestId: string;
  details?: unknown;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Operação realizada com sucesso.',
  statusCode = 200
): Response {
  const payload: SuccessResponse<T> = {
    success: true,
    message,
    data,
  };
  return res.status(statusCode).json(payload);
}

export function sendNoContent(res: Response): Response {
  return res.status(204).send();
}
