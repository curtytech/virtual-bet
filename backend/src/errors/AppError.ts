export type InternalErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'INVALID_TOKEN'
  | 'EXPIRED_TOKEN'
  | 'ACCESS_DENIED'
  | 'USER_NOT_FOUND'
  | 'EMAIL_ALREADY_EXISTS'
  | 'ACCOUNT_BLOCKED'
  | 'INSUFFICIENT_BALANCE'
  | 'EVENT_CLOSED'
  | 'INVALID_ODD'
  | 'ODD_CHANGED'
  | 'BET_NOT_FOUND'
  | 'DUPLICATE_TRANSACTION'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_SERVER_ERROR';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: InternalErrorCode;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode: number,
    errorCode: InternalErrorCode,
    details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
