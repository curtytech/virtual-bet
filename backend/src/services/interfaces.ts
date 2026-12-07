import {
  AdminDashboardDTO,
  AuditLogResponseDTO,
  AuthResponseDTO,
  BetResponseDTO,
  CategoryResponseDTO,
  CreateBetDTO,
  CreateCategoryDTO,
  CreateEventDTO,
  CreateOddDTO,
  CreateParticipantDTO,
  CreateResultDTO,
  CreateUserDTO,
  EventResponseDTO,
  LoginDTO,
  OddResponseDTO,
  ParticipantResponseDTO,
  ResultResponseDTO,
  TransactionResponseDTO,
  UpdateCategoryDTO,
  UpdateEventDTO,
  UpdateEventStatusDTO,
  UpdateOddDTO,
  UpdateOddStatusDTO,
  UpdateParticipantDTO,
  UpdatePasswordDTO,
  UpdateUserDTO,
  UpdateUserStatusDTO,
  UserResponseDTO,
  WalletResponseDTO,
} from '../dtos';

export interface IAuthService {
  register(data: CreateUserDTO): Promise<AuthResponseDTO>;
  login(data: LoginDTO): Promise<AuthResponseDTO>;
  logout(sessionId: string): Promise<void>;
}

export interface IUserService {
  findMe(userId: number): Promise<UserResponseDTO>;
  updateMe(userId: number, data: UpdateUserDTO): Promise<UserResponseDTO>;
  updatePassword(userId: number, data: UpdatePasswordDTO): Promise<void>;
  findAll(): Promise<UserResponseDTO[]>;
  findById(id: number): Promise<UserResponseDTO>;
  changeStatus(id: number, data: UpdateUserStatusDTO): Promise<UserResponseDTO>;
}

export interface ICategoryService {
  findAll(): Promise<CategoryResponseDTO[]>;
  findById(id: number): Promise<CategoryResponseDTO>;
  create(data: CreateCategoryDTO): Promise<CategoryResponseDTO>;
  update(id: number, data: UpdateCategoryDTO): Promise<CategoryResponseDTO>;
  remove(id: number): Promise<void>;
}

export interface IParticipantService {
  findAll(): Promise<ParticipantResponseDTO[]>;
  findById(id: number): Promise<ParticipantResponseDTO>;
  create(data: CreateParticipantDTO): Promise<ParticipantResponseDTO>;
  update(id: number, data: UpdateParticipantDTO): Promise<ParticipantResponseDTO>;
  remove(id: number): Promise<void>;
}

export interface IEventService {
  findAll(): Promise<EventResponseDTO[]>;
  findById(id: number): Promise<EventResponseDTO>;
  create(data: CreateEventDTO): Promise<EventResponseDTO>;
  update(id: number, data: UpdateEventDTO): Promise<EventResponseDTO>;
  changeStatus(id: number, data: UpdateEventStatusDTO): Promise<EventResponseDTO>;
  cancel(id: number, adminId: number): Promise<EventResponseDTO>;
  remove(id: number): Promise<void>;
}

export interface IOddService {
  findByEventId(eventId: number): Promise<OddResponseDTO[]>;
  findById(id: number): Promise<OddResponseDTO>;
  create(eventId: number, data: CreateOddDTO): Promise<OddResponseDTO>;
  update(id: number, data: UpdateOddDTO): Promise<OddResponseDTO>;
  changeStatus(id: number, data: UpdateOddStatusDTO): Promise<OddResponseDTO>;
  remove(id: number): Promise<void>;
}

export interface IWalletService {
  findByUserId(userId: number): Promise<WalletResponseDTO>;
  findTransactions(userId: number): Promise<TransactionResponseDTO[]>;
  findTransactionById(
    userId: number,
    transactionId: number
  ): Promise<TransactionResponseDTO>;
}

export interface IBetService {
  create(userId: number, data: CreateBetDTO): Promise<BetResponseDTO>;
  findAllByUser(userId: number): Promise<BetResponseDTO[]>;
  findByIdForUser(userId: number, betId: number): Promise<BetResponseDTO>;
}

export interface IResultService {
  findByEventId(eventId: number): Promise<ResultResponseDTO>;
  create(
    eventId: number,
    adminId: number,
    data: CreateResultDTO
  ): Promise<ResultResponseDTO>;
}

export interface IAdminService {
  getDashboard(): Promise<AdminDashboardDTO>;
  findAllBets(): Promise<BetResponseDTO[]>;
  findBetById(id: number): Promise<BetResponseDTO>;
  findAllTransactions(): Promise<TransactionResponseDTO[]>;
  findLogs(): Promise<AuditLogResponseDTO[]>;
}
