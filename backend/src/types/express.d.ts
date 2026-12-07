import { Role, UserStatus } from '../enums';

export interface AuthenticatedUser {
  id: number;
  role: Role;
  status: UserStatus;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      user?: AuthenticatedUser;
    }
  }
}
