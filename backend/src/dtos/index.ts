import {
  BetStatus,
  EventStatus,
  MatchOutcome,
  OddStatus,
  Role,
  TransactionType,
  UserStatus,
} from '../enums';

// Auth & Users
export interface CreateUserDTO {
  nome: string;
  email: string;
  senha: string;
}

export interface LoginDTO {
  email: string;
  senha: string;
}

export interface UpdateUserDTO {
  nome?: string;
  email?: string;
}

export interface UpdatePasswordDTO {
  senhaAtual: string;
  novaSenha: string;
}

export interface UpdateUserStatusDTO {
  status: UserStatus;
}

export interface UserResponseDTO {
  id: number;
  nome: string;
  email: string;
  role: Role;
  status: UserStatus;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AuthResponseDTO {
  user: UserResponseDTO;
  token: string;
}

// Categories
export interface CreateCategoryDTO {
  nome: string;
  descricao?: string;
  ativo?: boolean;
}

export interface UpdateCategoryDTO {
  nome?: string;
  descricao?: string;
  ativo?: boolean;
}

export interface CategoryResponseDTO {
  id: number;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  criadoEm: string;
}

// Participants
export interface CreateParticipantDTO {
  categoriaId: number;
  nome: string;
  ativo?: boolean;
}

export interface UpdateParticipantDTO {
  categoriaId?: number;
  nome?: string;
  ativo?: boolean;
}

export interface ParticipantResponseDTO {
  id: number;
  categoriaId: number;
  nome: string;
  ativo: boolean;
  criadoEm: string;
}

// Events
export interface CreateEventDTO {
  categoriaId: number;
  titulo: string;
  descricao?: string;
  dataInicio: string;
  participanteIds: number[];
  status?: EventStatus;
}

export interface UpdateEventDTO {
  categoriaId?: number;
  titulo?: string;
  descricao?: string;
  dataInicio?: string;
  participanteIds?: number[];
}

export interface UpdateEventStatusDTO {
  status: EventStatus;
}

export interface EventResponseDTO {
  id: number;
  categoriaId: number;
  titulo: string;
  descricao: string | null;
  dataInicio: string;
  status: EventStatus;
  participanteIds: number[];
  criadoEm: string;
  atualizadoEm: string;
}

// Odds
export interface CreateOddDTO {
  descricao: string;
  odd: string;
  status?: OddStatus;
}

export interface UpdateOddDTO {
  descricao?: string;
  odd?: string;
}

export interface UpdateOddStatusDTO {
  status: OddStatus;
}

export interface OddResponseDTO {
  id: number;
  eventoId: number;
  descricao: string;
  odd: number;
  versao: number;
  status: OddStatus;
  criadoEm: string;
  atualizadoEm: string;
}

// Wallet & Transactions
export interface WalletResponseDTO {
  id: number;
  usuarioId: number;
  saldo: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface TransactionResponseDTO {
  id: number;
  carteiraId: number;
  apostaId: number | null;
  tipo: TransactionType;
  valor: number;
  saldoAnterior: number;
  saldoPosterior: number;
  referencia: string;
  criadoEm: string;
}

// Bets
export interface CreateBetDTO {
  cotacao_id: number;
  valor: string;
  versao: number;
  chave_idempotencia: string;
}

export interface PaginationQueryDTO {
  page?: number;
  limit?: number;
}

export interface BetResponseDTO {
  id: number;
  usuarioId: number;
  cotacaoId: number;
  valor: number;
  oddRegistrada: number;
  retornoPrevisto: number;
  retornoFinal: number | null;
  status: BetStatus;
  chaveIdempotencia: string;
  criadoEm: string;
  finalizadoEm: string | null;
  golsMandante?: number | null;
  golsVisitante?: number | null;
}

// Results
export interface CreateResultDTO {
  cotacaoVencedoraId?: number;
  golsMandante?: number | null;
  golsVisitante?: number | null;
  descricao?: string;
}

export interface ResultResponseDTO {
  id: number;
  eventoId: number;
  cotacaoVencedoraId: number;
  golsMandante: number | null;
  golsVisitante: number | null;
  desfecho: MatchOutcome | null;
  descricao: string | null;
  registradoPor: number;
  criadoEm: string;
}

// Admin
export interface AdminDashboardDTO {
  totalUsuarios: number;
  totalEventosAbertos: number;
  totalApostasPendentes: number;
  volumeSimuladoTotal: number;
}

export interface AuditLogResponseDTO {
  id: number;
  usuarioId: number | null;
  acao: string;
  entidade: string;
  entidadeId: number | null;
  detalhes: Record<string, unknown>;
  criadoEm: string;
}
