export enum Role {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  BLOCKED = 'BLOCKED',
  INACTIVE = 'INACTIVE',
}

export enum EventStatus {
  SCHEDULED = 'SCHEDULED',
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  FINISHED = 'FINISHED',
  CANCELED = 'CANCELED',
}

export enum OddStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED',
}

export enum BetStatus {
  PENDING = 'PENDING',
  WON = 'WON',
  LOST = 'LOST',
  CANCELED = 'CANCELED',
}

export enum TransactionType {
  INITIAL_CREDIT = 'INITIAL_CREDIT',
  BET = 'BET',
  REWARD = 'REWARD',
  REFUND = 'REFUND',
}

export type MatchOutcome = 'HOME' | 'DRAW' | 'AWAY';
