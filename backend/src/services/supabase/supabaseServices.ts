import { PostgrestError } from '@supabase/supabase-js';
import { getSupabaseClient } from '../../database/supabase';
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
} from '../../dtos';
import {
  BetStatus,
  EventStatus,
  MatchOutcome,
  OddStatus,
  Role,
  TransactionType,
  UserStatus,
} from '../../enums';
import { AppError } from '../../errors/AppError';
import { hashPassword, signJwt, verifyPassword } from '../../utils/security';
import {
  extractTeamsFromTitle,
  formatScoreDescription,
  inferOddOutcome,
  resolveBetSettlementStatus,
  resolveMatchOutcome,
  resolveWinningOddForScore,
  validateFootballScore,
} from '../betResult.service';
import {
  IAdminService,
  IAuthService,
  IBetService,
  ICategoryService,
  IEventService,
  IOddService,
  IParticipantService,
  IResultService,
  IUserService,
  IWalletService,
} from '../interfaces';

const INITIAL_BALANCE = 1000;

const nowIso = () => new Date().toISOString();
const nowDate = () => new Date().toISOString().slice(0, 10);
const nowTime = () => new Date().toISOString().slice(11, 19);

function handleDbError(error: PostgrestError, context: string): never {
  if (error.code === '23505') {
    throw new AppError(
      `Registro duplicado em ${context}.`,
      409,
      'CONFLICT',
      error.message
    );
  }
  if (error.code === '23503') {
    throw new AppError(
      `Referência não encontrada ao salvar em ${context}.`,
      404,
      'NOT_FOUND',
      error.message
    );
  }
  throw new AppError(
    `Erro ao acessar banco de dados (${context}): ${error.message}`,
    500,
    'INTERNAL_SERVER_ERROR'
  );
}

function normalizeRole(value: unknown): Role {
  return String(value ?? '').toUpperCase() === Role.ADMIN
    ? Role.ADMIN
    : Role.USER;
}

function normalizeUserStatus(value: unknown): UserStatus {
  const upper = String(value ?? '').toUpperCase();
  if (upper === UserStatus.BLOCKED) return UserStatus.BLOCKED;
  if (upper === UserStatus.INACTIVE) return UserStatus.INACTIVE;
  return UserStatus.ACTIVE;
}

function normalizeEventStatus(value: unknown): EventStatus {
  const upper = String(value ?? '').toUpperCase();
  if (upper === EventStatus.OPEN || upper === 'ACTIVE') return EventStatus.OPEN;
  if (upper === EventStatus.CLOSED) return EventStatus.CLOSED;
  if (upper === EventStatus.FINISHED) return EventStatus.FINISHED;
  if (upper === EventStatus.CANCELED) return EventStatus.CANCELED;
  return EventStatus.SCHEDULED;
}

function normalizeOddStatus(value: unknown): OddStatus {
  const upper = String(value ?? '').toUpperCase();
  if (upper === OddStatus.SUSPENDED) return OddStatus.SUSPENDED;
  if (upper === OddStatus.CLOSED) return OddStatus.CLOSED;
  return OddStatus.ACTIVE;
}

function normalizeBetStatus(value: unknown): BetStatus {
  const upper = String(value ?? '').toUpperCase();
  if (upper === BetStatus.WON) return BetStatus.WON;
  if (upper === BetStatus.LOST) return BetStatus.LOST;
  if (upper === BetStatus.CANCELED) return BetStatus.CANCELED;
  return BetStatus.PENDING;
}

function normalizeTransactionType(value: unknown): TransactionType {
  const upper = String(value ?? '').toUpperCase();
  if (upper === TransactionType.INITIAL_CREDIT)
    return TransactionType.INITIAL_CREDIT;
  if (upper === TransactionType.REWARD) return TransactionType.REWARD;
  if (upper === TransactionType.REFUND) return TransactionType.REFUND;
  return TransactionType.BET;
}

function mapUser(row: Record<string, unknown>): UserResponseDTO {
  return {
    id: Number(row.id),
    nome: String(row.nome ?? ''),
    email: String(row.email ?? ''),
    role: normalizeRole(row.role),
    status: normalizeUserStatus(row.status),
    criadoEm: String(row.criado_em ?? ''),
    atualizadoEm: String(row.atualizado_em ?? row.criado_em ?? ''),
  };
}

function mapCategory(row: Record<string, unknown>): CategoryResponseDTO {
  return {
    id: Number(row.id),
    nome: String(row.nome ?? ''),
    descricao: row.descricao != null ? String(row.descricao) : null,
    ativo: row.ativo === null || row.ativo === undefined ? true : Boolean(row.ativo),
    criadoEm: String(row.criado_em ?? ''),
  };
}

function mapParticipant(row: Record<string, unknown>): ParticipantResponseDTO {
  return {
    id: Number(row.id),
    categoriaId: Number(row.categoria_id),
    nome: String(row.nome ?? ''),
    ativo:
      row.ativos === null || row.ativos === undefined
        ? true
        : Boolean(row.ativos),
    criadoEm: String(row.criado_em ?? ''),
  };
}

function mapEvent(
  row: Record<string, unknown>,
  participanteIds: number[]
): EventResponseDTO {
  return {
    id: Number(row.id),
    categoriaId: Number(row.categoria_id),
    titulo: String(row.titulo ?? ''),
    descricao: row.descricao != null ? String(row.descricao) : null,
    dataInicio: String(row.data_inicio ?? ''),
    status: normalizeEventStatus(row.status),
    participanteIds,
    criadoEm: String(row.criado_em ?? ''),
    atualizadoEm: String(row.atualizado_em ?? row.criado_em ?? ''),
  };
}

function mapOdd(row: Record<string, unknown>): OddResponseDTO {
  return {
    id: Number(row.id),
    eventoId: Number(row.evento_id),
    descricao: String(row.descricao ?? ''),
    odd: Number(row.odd),
    versao: Number(row.versao ?? 1),
    status: normalizeOddStatus(row.status),
    criadoEm: String(row.criado_em ?? ''),
    atualizadoEm: String(row.atualizado_em ?? row.criado_em ?? ''),
  };
}

function mapWallet(row: Record<string, unknown>): WalletResponseDTO {
  return {
    id: Number(row.id),
    usuarioId: Number(row.usuario_id),
    saldo: Number(row.saldo ?? 0),
    criadoEm: String(row.criado_em ?? ''),
    atualizadoEm: String(row.atualizado_em ?? row.criado_em ?? ''),
  };
}

function mapTransaction(row: Record<string, unknown>): TransactionResponseDTO {
  return {
    id: Number(row.id),
    carteiraId: Number(row.carteira_id),
    apostaId: row.aposta_id != null ? Number(row.aposta_id) : null,
    tipo: normalizeTransactionType(row.tipo),
    valor: Number(row.valor ?? 0),
    saldoAnterior: Number(row.saldo_anterior ?? 0),
    saldoPosterior: Number(row.saldo_posterior ?? 0),
    referencia: String(row.referencia ?? ''),
    criadoEm: String(row.criado_em ?? ''),
  };
}

function mapBet(row: Record<string, unknown>): BetResponseDTO {
  return {
    id: Number(row.id),
    usuarioId: Number(row.usuario_id),
    cotacaoId: Number(row.cotacao_id),
    valor: Number(row.valor ?? 0),
    oddRegistrada: Number(row.odd_registrada ?? 0),
    retornoPrevisto: Number(row.retorno_previsto ?? 0),
    retornoFinal: row.retorno_final != null ? Number(row.retorno_final) : null,
    status: normalizeBetStatus(row.status),
    chaveIdempotencia: String(row.chave_idempotencia ?? ''),
    criadoEm: String(row.criado_em ?? ''),
    finalizadoEm: row.finalizado_em != null ? String(row.finalizado_em) : null,
  };
}

function parseNullableGoal(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
}

function normalizeOutcome(value: unknown): MatchOutcome | null {
  const upper = String(value ?? '').toUpperCase();
  if (upper === 'HOME' || upper === 'DRAW' || upper === 'AWAY') {
    return upper;
  }
  return null;
}

function mapResult(
  row: Record<string, unknown>,
  fallbackMeta?: {
    golsMandante?: unknown;
    golsVisitante?: unknown;
    desfecho?: unknown;
  }
): ResultResponseDTO {
  const golsMandante =
    parseNullableGoal(row.gols_mandante) ??
    parseNullableGoal(fallbackMeta?.golsMandante);
  const golsVisitante =
    parseNullableGoal(row.gols_visitante) ??
    parseNullableGoal(fallbackMeta?.golsVisitante);
  const desfecho =
    golsMandante !== null && golsVisitante !== null
      ? resolveMatchOutcome(golsMandante, golsVisitante)
      : normalizeOutcome(row.desfecho ?? fallbackMeta?.desfecho);

  return {
    id: Number(row.id),
    eventoId: Number(row.evento_id),
    cotacaoVencedoraId: Number(row.cotacao_vencedora_id),
    golsMandante,
    golsVisitante,
    desfecho,
    descricao: row.descricao != null ? String(row.descricao) : null,
    registradoPor: Number(row.registrado_por),
    criadoEm: String(row.criado_em ?? ''),
  };
}

function isMissingColumnError(error: PostgrestError | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST204' ||
    error.code === '42703' ||
    /column .* does not exist|could not find the .* column/i.test(error.message)
  );
}

async function fetchResultMetaFromLogs(
  resultId: number
): Promise<{
  golsMandante?: unknown;
  golsVisitante?: unknown;
  desfecho?: unknown;
} | undefined> {
  const supabase = getSupabaseClient();
  const { data } = await supabase
    .from('logs')
    .select('detalhes')
    .eq('acao', 'REGISTER_RESULT')
    .eq('entidade', 'resultados')
    .eq('entidade_id', resultId)
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (data?.detalhes && typeof data.detalhes === 'object') {
    return data.detalhes as Record<string, unknown>;
  }
  return undefined;
}

async function fetchScoresByOddIds(
  oddIds: number[]
): Promise<Map<number, { golsMandante: number | null; golsVisitante: number | null }>> {
  const resultMap = new Map<
    number,
    { golsMandante: number | null; golsVisitante: number | null }
  >();
  if (oddIds.length === 0) return resultMap;

  const supabase = getSupabaseClient();
  const { data: oddRows } = await supabase
    .from('cotacoes')
    .select('id, evento_id')
    .in('id', oddIds);

  const eventByOdd = new Map<number, number>();
  const eventIds = new Set<number>();
  for (const row of oddRows ?? []) {
    const oddId = Number(row.id);
    const eventId = Number(row.evento_id);
    eventByOdd.set(oddId, eventId);
    eventIds.add(eventId);
  }

  if (eventIds.size === 0) return resultMap;

  const { data: resultRows } = await supabase
    .from('resultados')
    .select('*')
    .in('evento_id', Array.from(eventIds));

  const scoreByEvent = new Map<
    number,
    { golsMandante: number | null; golsVisitante: number | null }
  >();
  for (const rRow of resultRows ?? []) {
    const evId = Number(rRow.evento_id);
    let mapped = mapResult(rRow);
    if (mapped.golsMandante === null && mapped.golsVisitante === null) {
      const meta = await fetchResultMetaFromLogs(mapped.id);
      mapped = mapResult(rRow, meta);
    }
    scoreByEvent.set(evId, {
      golsMandante: mapped.golsMandante,
      golsVisitante: mapped.golsVisitante,
    });
  }

  for (const [oddId, evId] of eventByOdd.entries()) {
    const score = scoreByEvent.get(evId);
    if (score) {
      resultMap.set(oddId, score);
    }
  }
  return resultMap;
}

async function creditWalletOptimistic(
  userId: number,
  amount: number
): Promise<{ walletId: number; saldoAnterior: number; saldoPosterior: number }> {
  const supabase = getSupabaseClient();
  for (let attempt = 0; attempt < 3; attempt++) {
    const wallet = await supabaseWalletService.findByUserId(userId);
    const saldoAnterior = wallet.saldo;
    const saldoPosterior = Number((saldoAnterior + amount).toFixed(2));

    const { data: updated, error } = await supabase
      .from('carteiras')
      .update({ saldo: saldoPosterior, atualizado_em: nowIso() })
      .eq('id', wallet.id)
      .eq('saldo', saldoAnterior)
      .select('id')
      .maybeSingle();

    if (error) handleDbError(error, 'carteiras');
    if (updated) {
      return { walletId: wallet.id, saldoAnterior, saldoPosterior };
    }
  }

  throw new AppError(
    'Conflito de concorrência ao creditar carteira.',
    409,
    'CONFLICT'
  );
}

function mapLog(row: Record<string, unknown>): AuditLogResponseDTO {
  return {
    id: Number(row.id),
    usuarioId: row.usuario_id != null ? Number(row.usuario_id) : null,
    acao: String(row.acao ?? ''),
    entidade: String(row.entidade ?? ''),
    entidadeId: row.entidade_id != null ? Number(row.entidade_id) : null,
    detalhes:
      row.detalhes && typeof row.detalhes === 'object'
        ? (row.detalhes as Record<string, unknown>)
        : {},
    criadoEm: String(row.criado_em ?? ''),
  };
}

async function createSessionAndToken(user: UserResponseDTO): Promise<string> {
  const supabase = getSupabaseClient();
  const createdAt = nowIso();
  // Calcula expiração provisória usando signJwt depois de obter o id da sessão
  const placeholderExp = new Date(Date.now() + 3600 * 1000).toISOString();

  const { data: session, error } = await supabase
    .from('sessoes')
    .insert({
      usuario_id: user.id,
      expira_em: placeholderExp,
      revogado_em: null,
      criado_em: createdAt,
    })
    .select('id')
    .single();

  if (error || !session) {
    handleDbError(
      error ?? ({ message: 'Falha ao criar sessão' } as PostgrestError),
      'sessoes'
    );
  }

  const sessionId = Number(session.id);
  const { token, expiresAt } = signJwt({
    sub: user.id,
    role: user.role,
    sid: sessionId,
  });

  await supabase
    .from('sessoes')
    .update({ expira_em: expiresAt.toISOString() })
    .eq('id', sessionId);

  return token;
}

async function writeAuditLog(params: {
  usuarioId: number | null;
  acao: string;
  entidade: string;
  entidadeId: number | null;
  detalhes: Record<string, unknown>;
}): Promise<void> {
  const supabase = getSupabaseClient();
  await supabase.from('logs').insert({
    usuario_id: params.usuarioId,
    acao: params.acao,
    entidade: params.entidade,
    entidade_id: params.entidadeId,
    detalhes: params.detalhes,
    criado_em: nowIso(),
  });
}

async function insertTransaction(params: {
  carteiraId: number;
  apostaId: number | null;
  tipo: TransactionType;
  valor: number;
  saldoAnterior: number;
  saldoPosterior: number;
  referencia: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('transacoes').insert({
    carteira_id: params.carteiraId,
    aposta_id: params.apostaId,
    tipo: params.tipo,
    valor: Math.round(params.valor),
    saldo_anterior: Math.round(params.saldoAnterior),
    saldo_posterior: Math.round(params.saldoPosterior),
    referencia: params.referencia,
    criado_em: nowIso(),
  });
  if (error) {
    handleDbError(error, 'transacoes');
  }
}

export const supabaseAuthService: IAuthService = {
  async register(data: CreateUserDTO): Promise<AuthResponseDTO> {
    const supabase = getSupabaseClient();
    const emailNormalized = data.email.trim().toLowerCase();

    const { data: existing, error: checkError } = await supabase
      .from('usuarios')
      .select('id')
      .ilike('email', emailNormalized)
      .maybeSingle();

    if (checkError) handleDbError(checkError, 'usuarios');
    if (existing) {
      throw new AppError('E-mail já cadastrado.', 409, 'EMAIL_ALREADY_EXISTS');
    }

    const timestamp = nowIso();
    const { data: created, error: createError } = await supabase
      .from('usuarios')
      .insert({
        nome: data.nome.trim(),
        email: emailNormalized,
        senha: hashPassword(data.senha),
        role: Role.USER,
        status: UserStatus.ACTIVE,
        criado_em: timestamp,
        atualizado_em: timestamp,
      })
      .select('id, nome, email, role, status, criado_em, atualizado_em')
      .single();

    if (createError || !created) {
      handleDbError(
        createError ?? ({ message: 'Falha ao criar usuário' } as PostgrestError),
        'usuarios'
      );
    }

    const user = mapUser(created);

    const { data: wallet, error: walletError } = await supabase
      .from('carteiras')
      .insert({
        usuario_id: user.id,
        saldo: INITIAL_BALANCE,
        criado_em: timestamp,
        atualizado_em: timestamp,
      })
      .select('id')
      .single();

    if (walletError || !wallet) {
      handleDbError(
        walletError ?? ({ message: 'Falha ao criar carteira' } as PostgrestError),
        'carteiras'
      );
    }

    await insertTransaction({
      carteiraId: Number(wallet.id),
      apostaId: null,
      tipo: TransactionType.INITIAL_CREDIT,
      valor: INITIAL_BALANCE,
      saldoAnterior: 0,
      saldoPosterior: INITIAL_BALANCE,
      referencia: `INIT-USER-${user.id}`,
    });

    const token = await createSessionAndToken(user);
    return { user, token };
  },

  async login(data: LoginDTO): Promise<AuthResponseDTO> {
    const supabase = getSupabaseClient();
    const emailNormalized = data.email.trim().toLowerCase();

    const { data: row, error } = await supabase
      .from('usuarios')
      .select('id, nome, email, senha, role, status, criado_em, atualizado_em')
      .ilike('email', emailNormalized)
      .maybeSingle();

    if (error) handleDbError(error, 'usuarios');
    if (!row || !verifyPassword(data.senha, String(row.senha ?? ''))) {
      throw new AppError('Credenciais inválidas.', 401, 'INVALID_CREDENTIALS');
    }

    const user = mapUser(row);
    if (user.status === UserStatus.BLOCKED) {
      throw new AppError('Conta bloqueada.', 403, 'ACCOUNT_BLOCKED');
    }
    if (user.status === UserStatus.INACTIVE) {
      throw new AppError('Conta inativa.', 403, 'ACCESS_DENIED');
    }

    const token = await createSessionAndToken(user);
    return { user, token };
  },

  async logout(sessionId: string): Promise<void> {
    const sid = Number(sessionId);
    if (!Number.isFinite(sid) || sid <= 0) return;

    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('sessoes')
      .update({ revogado_em: nowIso() })
      .eq('id', sid);

    if (error) handleDbError(error, 'sessoes');
  },
};

export const supabaseUserService: IUserService = {
  async findMe(userId: number): Promise<UserResponseDTO> {
    return this.findById(userId);
  },

  async updateMe(userId: number, data: UpdateUserDTO): Promise<UserResponseDTO> {
    const supabase = getSupabaseClient();
    await this.findById(userId);

    const updates: Record<string, unknown> = { atualizado_em: nowIso() };
    if (data.nome !== undefined) updates.nome = data.nome.trim();
    if (data.email !== undefined) {
      const emailNormalized = data.email.trim().toLowerCase();
      const { data: existing, error: dupErr } = await supabase
        .from('usuarios')
        .select('id')
        .ilike('email', emailNormalized)
        .neq('id', userId)
        .maybeSingle();
      if (dupErr) handleDbError(dupErr, 'usuarios');
      if (existing) {
        throw new AppError('E-mail já cadastrado.', 409, 'EMAIL_ALREADY_EXISTS');
      }
      updates.email = emailNormalized;
    }

    const { data: updated, error } = await supabase
      .from('usuarios')
      .update(updates)
      .eq('id', userId)
      .select('id, nome, email, role, status, criado_em, atualizado_em')
      .single();

    if (error || !updated) {
      handleDbError(
        error ?? ({ message: 'Falha ao atualizar usuário' } as PostgrestError),
        'usuarios'
      );
    }
    return mapUser(updated);
  },

  async updatePassword(userId: number, data: UpdatePasswordDTO): Promise<void> {
    const supabase = getSupabaseClient();
    const { data: row, error } = await supabase
      .from('usuarios')
      .select('id, senha')
      .eq('id', userId)
      .maybeSingle();

    if (error) handleDbError(error, 'usuarios');
    if (!row) {
      throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    }

    if (!verifyPassword(data.senhaAtual, String(row.senha ?? ''))) {
      throw new AppError('Senha atual incorreta.', 401, 'INVALID_CREDENTIALS');
    }

    const { error: updateErr } = await supabase
      .from('usuarios')
      .update({
        senha: hashPassword(data.novaSenha),
        atualizado_em: nowIso(),
      })
      .eq('id', userId);

    if (updateErr) handleDbError(updateErr, 'usuarios');
  },

  async findAll(): Promise<UserResponseDTO[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select('id, nome, email, role, status, criado_em, atualizado_em')
      .order('id', { ascending: true });

    if (error) handleDbError(error, 'usuarios');
    return (data ?? []).map(mapUser);
  },

  async findById(id: number): Promise<UserResponseDTO> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select('id, nome, email, role, status, criado_em, atualizado_em')
      .eq('id', id)
      .maybeSingle();

    if (error) handleDbError(error, 'usuarios');
    if (!data) {
      throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    }
    return mapUser(data);
  },

  async changeStatus(
    id: number,
    data: UpdateUserStatusDTO
  ): Promise<UserResponseDTO> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const { data: updated, error } = await supabase
      .from('usuarios')
      .update({ status: data.status, atualizado_em: nowIso() })
      .eq('id', id)
      .select('id, nome, email, role, status, criado_em, atualizado_em')
      .single();

    if (error || !updated) {
      handleDbError(
        error ?? ({ message: 'Falha ao atualizar status' } as PostgrestError),
        'usuarios'
      );
    }
    return mapUser(updated);
  },
};

export const supabaseCategoryService: ICategoryService = {
  async findAll(): Promise<CategoryResponseDTO[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .order('id', { ascending: true });

    if (error) handleDbError(error, 'categorias');
    return (data ?? []).map(mapCategory);
  },

  async findById(id: number): Promise<CategoryResponseDTO> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) handleDbError(error, 'categorias');
    if (!data) {
      throw new AppError('Categoria não encontrada.', 404, 'NOT_FOUND');
    }
    return mapCategory(data);
  },

  async create(data: CreateCategoryDTO): Promise<CategoryResponseDTO> {
    const supabase = getSupabaseClient();
    const { data: created, error } = await supabase
      .from('categorias')
      .insert({
        nome: data.nome.trim(),
        descricao: data.descricao ?? null,
        ativo: data.ativo ?? true,
        criado_em: nowIso(),
      })
      .select('*')
      .single();

    if (error || !created) {
      handleDbError(
        error ?? ({ message: 'Falha ao criar categoria' } as PostgrestError),
        'categorias'
      );
    }
    return mapCategory(created);
  },

  async update(
    id: number,
    data: UpdateCategoryDTO
  ): Promise<CategoryResponseDTO> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const updates: Record<string, unknown> = {};
    if (data.nome !== undefined) updates.nome = data.nome.trim();
    if (data.descricao !== undefined) updates.descricao = data.descricao;
    if (data.ativo !== undefined) updates.ativo = data.ativo;

    if (Object.keys(updates).length === 0) {
      return this.findById(id);
    }

    const { data: updated, error } = await supabase
      .from('categorias')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      handleDbError(
        error ?? ({ message: 'Falha ao atualizar categoria' } as PostgrestError),
        'categorias'
      );
    }
    return mapCategory(updated);
  },

  async remove(id: number): Promise<void> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const { error } = await supabase
      .from('categorias')
      .update({ ativo: false })
      .eq('id', id);

    if (error) handleDbError(error, 'categorias');
  },
};

export const supabaseParticipantService: IParticipantService = {
  async findAll(): Promise<ParticipantResponseDTO[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('participantes')
      .select('*')
      .order('id', { ascending: true });

    if (error) handleDbError(error, 'participantes');
    return (data ?? []).map(mapParticipant);
  },

  async findById(id: number): Promise<ParticipantResponseDTO> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('participantes')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) handleDbError(error, 'participantes');
    if (!data) {
      throw new AppError('Participante não encontrado.', 404, 'NOT_FOUND');
    }
    return mapParticipant(data);
  },

  async create(data: CreateParticipantDTO): Promise<ParticipantResponseDTO> {
    const supabase = getSupabaseClient();
    await supabaseCategoryService.findById(data.categoriaId);

    const { data: created, error } = await supabase
      .from('participantes')
      .insert({
        categoria_id: data.categoriaId,
        nome: data.nome.trim(),
        ativos: data.ativo ?? true,
        criado_em: nowIso(),
      })
      .select('*')
      .single();

    if (error || !created) {
      handleDbError(
        error ?? ({ message: 'Falha ao criar participante' } as PostgrestError),
        'participantes'
      );
    }
    return mapParticipant(created);
  },

  async update(
    id: number,
    data: UpdateParticipantDTO
  ): Promise<ParticipantResponseDTO> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const updates: Record<string, unknown> = {};
    if (data.categoriaId !== undefined) {
      await supabaseCategoryService.findById(data.categoriaId);
      updates.categoria_id = data.categoriaId;
    }
    if (data.nome !== undefined) updates.nome = data.nome.trim();
    if (data.ativo !== undefined) updates.ativos = data.ativo;

    if (Object.keys(updates).length === 0) {
      return this.findById(id);
    }

    const { data: updated, error } = await supabase
      .from('participantes')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      handleDbError(
        error ??
          ({ message: 'Falha ao atualizar participante' } as PostgrestError),
        'participantes'
      );
    }
    return mapParticipant(updated);
  },

  async remove(id: number): Promise<void> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const { error } = await supabase
      .from('participantes')
      .update({ ativos: false })
      .eq('id', id);

    if (error) handleDbError(error, 'participantes');
  },
};

export const supabaseEventService: IEventService = {
  async findAll(): Promise<EventResponseDTO[]> {
    const supabase = getSupabaseClient();
    const [{ data: events, error: eventsErr }, { data: links, error: linksErr }] =
      await Promise.all([
        supabase.from('eventos').select('*').order('id', { ascending: true }),
        supabase.from('eventos_participantes').select('evento_id, participante_id'),
      ]);

    if (eventsErr) handleDbError(eventsErr, 'eventos');
    if (linksErr) handleDbError(linksErr, 'eventos_participantes');

    const byEvent = new Map<number, number[]>();
    for (const link of links ?? []) {
      const eventId = Number(link.evento_id);
      const list = byEvent.get(eventId) ?? [];
      list.push(Number(link.participante_id));
      byEvent.set(eventId, list);
    }

    return (events ?? []).map((ev) => mapEvent(ev, byEvent.get(Number(ev.id)) ?? []));
  },

  async findById(id: number): Promise<EventResponseDTO> {
    const supabase = getSupabaseClient();
    const { data: event, error } = await supabase
      .from('eventos')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) handleDbError(error, 'eventos');
    if (!event) {
      throw new AppError('Evento não encontrado.', 404, 'NOT_FOUND');
    }

    const { data: links, error: linksErr } = await supabase
      .from('eventos_participantes')
      .select('participante_id')
      .eq('evento_id', id);

    if (linksErr) handleDbError(linksErr, 'eventos_participantes');
    const participanteIds = (links ?? []).map((l) => Number(l.participante_id));
    return mapEvent(event, participanteIds);
  },

  async create(data: CreateEventDTO): Promise<EventResponseDTO> {
    const supabase = getSupabaseClient();
    await supabaseCategoryService.findById(data.categoriaId);

    const timestamp = nowIso();
    const { data: created, error } = await supabase
      .from('eventos')
      .insert({
        categoria_id: data.categoriaId,
        titulo: data.titulo.trim(),
        descricao: data.descricao ?? null,
        data_inicio: data.dataInicio,
        status: data.status ?? EventStatus.SCHEDULED,
        criado_em: timestamp,
        atualizado_em: timestamp,
      })
      .select('*')
      .single();

    if (error || !created) {
      handleDbError(
        error ?? ({ message: 'Falha ao criar evento' } as PostgrestError),
        'eventos'
      );
    }

    const eventId = Number(created.id);
    const uniqueParticipantIds = Array.from(new Set(data.participanteIds ?? []));
    if (uniqueParticipantIds.length > 0) {
      const { error: linkErr } = await supabase
        .from('eventos_participantes')
        .insert(
          uniqueParticipantIds.map((participanteId) => ({
            evento_id: eventId,
            participante_id: participanteId,
          }))
        );
      if (linkErr) handleDbError(linkErr, 'eventos_participantes');
    }

    return mapEvent(created, uniqueParticipantIds);
  },

  async update(id: number, data: UpdateEventDTO): Promise<EventResponseDTO> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const updates: Record<string, unknown> = { atualizado_em: nowIso() };
    if (data.categoriaId !== undefined) {
      await supabaseCategoryService.findById(data.categoriaId);
      updates.categoria_id = data.categoriaId;
    }
    if (data.titulo !== undefined) updates.titulo = data.titulo.trim();
    if (data.descricao !== undefined) updates.descricao = data.descricao;
    if (data.dataInicio !== undefined) updates.data_inicio = data.dataInicio;

    const { error } = await supabase
      .from('eventos')
      .update(updates)
      .eq('id', id);

    if (error) handleDbError(error, 'eventos');

    if (data.participanteIds !== undefined) {
      const { error: delErr } = await supabase
        .from('eventos_participantes')
        .delete()
        .eq('evento_id', id);
      if (delErr) handleDbError(delErr, 'eventos_participantes');

      const uniqueParticipantIds = Array.from(new Set(data.participanteIds));
      if (uniqueParticipantIds.length > 0) {
        const { error: insErr } = await supabase
          .from('eventos_participantes')
          .insert(
            uniqueParticipantIds.map((participanteId) => ({
              evento_id: id,
              participante_id: participanteId,
            }))
          );
        if (insErr) handleDbError(insErr, 'eventos_participantes');
      }
    }

    return this.findById(id);
  },

  async changeStatus(
    id: number,
    data: UpdateEventStatusDTO
  ): Promise<EventResponseDTO> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const { error } = await supabase
      .from('eventos')
      .update({ status: data.status, atualizado_em: nowIso() })
      .eq('id', id);

    if (error) handleDbError(error, 'eventos');
    return this.findById(id);
  },

  async cancel(id: number, adminId: number): Promise<EventResponseDTO> {
    const supabase = getSupabaseClient();
    const item = await this.findById(id);

    if (item.status === EventStatus.FINISHED) {
      throw new AppError(
        'Evento finalizado não pode ser cancelado.',
        409,
        'CONFLICT'
      );
    }

    const timestamp = nowIso();
    const { error: evErr } = await supabase
      .from('eventos')
      .update({ status: EventStatus.CANCELED, atualizado_em: timestamp })
      .eq('id', id);
    if (evErr) handleDbError(evErr, 'eventos');

    // Fecha cotações e reembolsa apostas pendentes do evento
    const { data: eventOdds, error: oddsErr } = await supabase
      .from('cotacoes')
      .select('id')
      .eq('evento_id', id);
    if (oddsErr) handleDbError(oddsErr, 'cotacoes');

    const oddIds = (eventOdds ?? []).map((o) => Number(o.id));
    if (oddIds.length > 0) {
      await supabase
        .from('cotacoes')
        .update({ status: OddStatus.CLOSED, atualizado_em: timestamp })
        .in('id', oddIds);

      const { data: pendingBets, error: betsErr } = await supabase
        .from('apostas')
        .select('*')
        .in('cotacao_id', oddIds)
        .eq('status', BetStatus.PENDING);
      if (betsErr) handleDbError(betsErr, 'apostas');

      const finTime = nowTime();
      for (const betRow of pendingBets ?? []) {
        const bet = mapBet(betRow);
        const wallet = await supabaseWalletService.findByUserId(bet.usuarioId);
        const saldoAnterior = wallet.saldo;
        const saldoPosterior = Number((saldoAnterior + bet.valor).toFixed(2));

        await supabase
          .from('carteiras')
          .update({ saldo: saldoPosterior, atualizado_em: nowIso() })
          .eq('id', wallet.id);

        await supabase
          .from('apostas')
          .update({
            status: BetStatus.CANCELED,
            retorno_final: bet.valor,
            finalizado_em: finTime,
          })
          .eq('id', bet.id);

        await insertTransaction({
          carteiraId: wallet.id,
          apostaId: bet.id,
          tipo: TransactionType.REFUND,
          valor: bet.valor,
          saldoAnterior,
          saldoPosterior,
          referencia: `REFUND-EVENT-${id}-BET-${bet.id}`,
        });
      }
    }

    await writeAuditLog({
      usuarioId: adminId,
      acao: 'CANCEL_EVENT',
      entidade: 'eventos',
      entidadeId: id,
      detalhes: { motivo: 'Cancelamento administrativo' },
    });

    return this.findById(id);
  },

  async remove(id: number): Promise<void> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const { error } = await supabase
      .from('eventos')
      .update({ status: EventStatus.CANCELED, atualizado_em: nowIso() })
      .eq('id', id);

    if (error) handleDbError(error, 'eventos');
  },
};

export const supabaseOddService: IOddService = {
  async findByEventId(eventId: number): Promise<OddResponseDTO[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cotacoes')
      .select('*')
      .eq('evento_id', eventId)
      .order('id', { ascending: true });

    if (error) handleDbError(error, 'cotacoes');
    return (data ?? []).map(mapOdd);
  },

  async findById(id: number): Promise<OddResponseDTO> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cotacoes')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) handleDbError(error, 'cotacoes');
    if (!data) {
      throw new AppError('Cotação não encontrada.', 404, 'INVALID_ODD');
    }
    return mapOdd(data);
  },

  async create(eventId: number, data: CreateOddDTO): Promise<OddResponseDTO> {
    const supabase = getSupabaseClient();
    await supabaseEventService.findById(eventId);

    const timestamp = nowIso();
    const { data: created, error } = await supabase
      .from('cotacoes')
      .insert({
        evento_id: eventId,
        descricao: data.descricao.trim(),
        odd: Number(data.odd),
        versao: 1,
        status: data.status ?? OddStatus.ACTIVE,
        criado_em: timestamp,
        atualizado_em: timestamp,
      })
      .select('*')
      .single();

    if (error || !created) {
      handleDbError(
        error ?? ({ message: 'Falha ao criar cotação' } as PostgrestError),
        'cotacoes'
      );
    }
    return mapOdd(created);
  },

  async update(id: number, data: UpdateOddDTO): Promise<OddResponseDTO> {
    const supabase = getSupabaseClient();
    const current = await this.findById(id);

    const updates: Record<string, unknown> = { atualizado_em: nowIso() };
    if (data.descricao !== undefined) updates.descricao = data.descricao.trim();
    if (data.odd !== undefined) {
      updates.odd = Number(data.odd);
      updates.versao = current.versao + 1;
    }

    const { data: updated, error } = await supabase
      .from('cotacoes')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      handleDbError(
        error ?? ({ message: 'Falha ao atualizar cotação' } as PostgrestError),
        'cotacoes'
      );
    }
    return mapOdd(updated);
  },

  async changeStatus(
    id: number,
    data: UpdateOddStatusDTO
  ): Promise<OddResponseDTO> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const { data: updated, error } = await supabase
      .from('cotacoes')
      .update({ status: data.status, atualizado_em: nowIso() })
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      handleDbError(
        error ?? ({ message: 'Falha ao alterar status da cotação' } as PostgrestError),
        'cotacoes'
      );
    }
    return mapOdd(updated);
  },

  async remove(id: number): Promise<void> {
    const supabase = getSupabaseClient();
    await this.findById(id);

    const { error } = await supabase
      .from('cotacoes')
      .update({ status: OddStatus.CLOSED, atualizado_em: nowIso() })
      .eq('id', id);

    if (error) handleDbError(error, 'cotacoes');
  },
};

export const supabaseWalletService: IWalletService = {
  async findByUserId(userId: number): Promise<WalletResponseDTO> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('carteiras')
      .select('*')
      .eq('usuario_id', userId)
      .maybeSingle();

    if (error) handleDbError(error, 'carteiras');
    if (!data) {
      throw new AppError('Carteira não encontrada.', 404, 'NOT_FOUND');
    }
    return mapWallet(data);
  },

  async findTransactions(userId: number): Promise<TransactionResponseDTO[]> {
    const supabase = getSupabaseClient();
    const wallet = await this.findByUserId(userId);

    const { data, error } = await supabase
      .from('transacoes')
      .select('*')
      .eq('carteira_id', wallet.id)
      .order('id', { ascending: false });

    if (error) handleDbError(error, 'transacoes');
    return (data ?? []).map(mapTransaction);
  },

  async findTransactionById(
    userId: number,
    transactionId: number
  ): Promise<TransactionResponseDTO> {
    const supabase = getSupabaseClient();
    const wallet = await this.findByUserId(userId);

    const { data, error } = await supabase
      .from('transacoes')
      .select('*')
      .eq('id', transactionId)
      .eq('carteira_id', wallet.id)
      .maybeSingle();

    if (error) handleDbError(error, 'transacoes');
    if (!data) {
      throw new AppError('Transação não encontrada.', 404, 'NOT_FOUND');
    }
    return mapTransaction(data);
  },
};

export const supabaseBetService: IBetService = {
  async create(userId: number, data: CreateBetDTO): Promise<BetResponseDTO> {
    const supabase = getSupabaseClient();
    const valorNum = Number(data.valor);

    const { data: existingRow, error: idemErr } = await supabase
      .from('apostas')
      .select('*')
      .eq('usuario_id', userId)
      .eq('chave_idempotencia', data.chave_idempotencia)
      .maybeSingle();

    if (idemErr) handleDbError(idemErr, 'apostas');
    if (existingRow) {
      const existing = mapBet(existingRow);
      if (
        existing.cotacaoId === data.cotacao_id &&
        existing.valor === valorNum
      ) {
        return existing;
      }
      throw new AppError(
        'Chave de idempotência já utilizada com payload diferente.',
        409,
        'DUPLICATE_TRANSACTION'
      );
    }

    const { data: oddRow, error: oddErr } = await supabase
      .from('cotacoes')
      .select('*')
      .eq('id', data.cotacao_id)
      .maybeSingle();

    if (oddErr) handleDbError(oddErr, 'cotacoes');
    if (!oddRow || normalizeOddStatus(oddRow.status) !== OddStatus.ACTIVE) {
      throw new AppError('Cotação inválida ou indisponível.', 409, 'INVALID_ODD');
    }

    const odd = mapOdd(oddRow);
    if (odd.versao !== data.versao) {
      throw new AppError(
        'A cotação foi alterada. Confirme o novo valor.',
        409,
        'ODD_CHANGED'
      );
    }

    const { data: eventRow, error: evErr } = await supabase
      .from('eventos')
      .select('id, status')
      .eq('id', odd.eventoId)
      .maybeSingle();

    if (evErr) handleDbError(evErr, 'eventos');
    if (!eventRow || normalizeEventStatus(eventRow.status) !== EventStatus.OPEN) {
      throw new AppError('Evento não está aberto para apostas.', 409, 'EVENT_CLOSED');
    }

    const wallet = await supabaseWalletService.findByUserId(userId);
    if (wallet.saldo < valorNum) {
      throw new AppError(
        'Saldo virtual insuficiente.',
        422,
        'INSUFFICIENT_BALANCE'
      );
    }

    const saldoAnterior = wallet.saldo;
    const saldoPosterior = Number((saldoAnterior - valorNum).toFixed(2));
    const timestamp = nowIso();

    const { data: updatedWallet, error: walletErr } = await supabase
      .from('carteiras')
      .update({ saldo: saldoPosterior, atualizado_em: timestamp })
      .eq('id', wallet.id)
      .eq('saldo', saldoAnterior)
      .select('id')
      .maybeSingle();

    if (walletErr) handleDbError(walletErr, 'carteiras');
    if (!updatedWallet) {
      throw new AppError(
        'Saldo atualizado concorrentemente. Tente novamente.',
        409,
        'CONFLICT'
      );
    }

    const retornoPrevisto = Number((valorNum * odd.odd).toFixed(2));
    const { data: createdBet, error: betErr } = await supabase
      .from('apostas')
      .insert({
        usuario_id: userId,
        cotacao_id: odd.id,
        valor: valorNum,
        odd_registrada: odd.odd,
        retorno_previsto: retornoPrevisto,
        retorno_final: null,
        status: BetStatus.PENDING,
        chave_idempotencia: data.chave_idempotencia,
        criado_em: nowDate(),
        finalizado_em: null,
      })
      .select('*')
      .single();

    if (betErr || !createdBet) {
      // Compensa débito em caso de erro ao criar aposta
      await supabase
        .from('carteiras')
        .update({ saldo: saldoAnterior, atualizado_em: nowIso() })
        .eq('id', wallet.id);

      handleDbError(
        betErr ?? ({ message: 'Falha ao criar aposta' } as PostgrestError),
        'apostas'
      );
    }

    const bet = mapBet(createdBet);

    await insertTransaction({
      carteiraId: wallet.id,
      apostaId: bet.id,
      tipo: TransactionType.BET,
      valor: valorNum,
      saldoAnterior,
      saldoPosterior,
      referencia: `BET-${bet.id}-${data.chave_idempotencia}`,
    });

    return bet;
  },

  async findAllByUser(userId: number): Promise<BetResponseDTO[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('apostas')
      .select('*')
      .eq('usuario_id', userId)
      .order('id', { ascending: false });

    if (error) handleDbError(error, 'apostas');
    const mappedBets = (data ?? []).map(mapBet);
    const scoresByOdd = await fetchScoresByOddIds(
      Array.from(new Set(mappedBets.map((b) => b.cotacaoId)))
    );

    return mappedBets.map((bet) => {
      const score = scoresByOdd.get(bet.cotacaoId);
      return {
        ...bet,
        golsMandante: score?.golsMandante ?? null,
        golsVisitante: score?.golsVisitante ?? null,
      };
    });
  },

  async findByIdForUser(userId: number, betId: number): Promise<BetResponseDTO> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('apostas')
      .select('*')
      .eq('id', betId)
      .eq('usuario_id', userId)
      .maybeSingle();

    if (error) handleDbError(error, 'apostas');
    if (!data) {
      throw new AppError('Aposta não encontrada.', 404, 'BET_NOT_FOUND');
    }
    const bet = mapBet(data);
    const scoresByOdd = await fetchScoresByOddIds([bet.cotacaoId]);
    const score = scoresByOdd.get(bet.cotacaoId);
    return {
      ...bet,
      golsMandante: score?.golsMandante ?? null,
      golsVisitante: score?.golsVisitante ?? null,
    };
  },
};

export const supabaseResultService: IResultService = {
  async findByEventId(eventId: number): Promise<ResultResponseDTO> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('resultados')
      .select('*')
      .eq('evento_id', eventId)
      .maybeSingle();

    if (error) handleDbError(error, 'resultados');
    if (!data) {
      throw new AppError('Resultado não encontrado.', 404, 'NOT_FOUND');
    }

    const mapped = mapResult(data);
    if (mapped.golsMandante === null && mapped.golsVisitante === null) {
      const meta = await fetchResultMetaFromLogs(mapped.id);
      return mapResult(data, meta);
    }
    return mapped;
  },

  async create(
    eventId: number,
    adminId: number,
    data: CreateResultDTO
  ): Promise<ResultResponseDTO> {
    const supabase = getSupabaseClient();

    const { data: existing, error: dupErr } = await supabase
      .from('resultados')
      .select('id')
      .eq('evento_id', eventId)
      .maybeSingle();

    if (dupErr) handleDbError(dupErr, 'resultados');
    if (existing) {
      throw new AppError(
        'Resultado já registrado para este evento.',
        409,
        'CONFLICT'
      );
    }

    const event = await supabaseEventService.findById(eventId);
    if (event.status === EventStatus.CANCELED) {
      throw new AppError(
        'Não é possível registrar resultado para evento cancelado.',
        409,
        'CONFLICT'
      );
    }
    if (event.status === EventStatus.FINISHED) {
      throw new AppError('Evento já finalizado.', 409, 'CONFLICT');
    }
    if (event.status !== EventStatus.CLOSED) {
      throw new AppError(
        'Encerre o evento (CLOSED) antes de registrar o resultado.',
        409,
        'CONFLICT'
      );
    }

    const score = validateFootballScore(data.golsMandante, data.golsVisitante);
    const eventOdds = await supabaseOddService.findByEventId(eventId);

    const [titleHome, titleAway] = extractTeamsFromTitle(event.titulo);
    let homeTeamName: string | null = titleHome;
    let awayTeamName: string | null = titleAway;
    if (event.participanteIds.length >= 2) {
      const { data: participantRows } = await supabase
        .from('participantes')
        .select('id, nome')
        .in('id', event.participanteIds.slice(0, 2));

      const byId = new Map<number, string>();
      for (const row of participantRows ?? []) {
        byId.set(Number(row.id), String(row.nome ?? ''));
      }
      homeTeamName = byId.get(event.participanteIds[0]) ?? homeTeamName;
      awayTeamName = byId.get(event.participanteIds[1]) ?? awayTeamName;
    }

    let winningOddId: number;
    let desfecho: MatchOutcome | null = null;
    let descricao = data.descricao ?? null;

    if (score.homeGoals !== null && score.awayGoals !== null) {
      const resolved = resolveWinningOddForScore({
        homeGoals: score.homeGoals,
        awayGoals: score.awayGoals,
        odds: eventOdds,
        homeTeamName,
        awayTeamName,
        explicitWinningOddId: data.cotacaoVencedoraId,
      });
      winningOddId = resolved.winningOddId;
      desfecho = resolved.outcome;
      if (descricao === null) {
        descricao = formatScoreDescription(
          score.homeGoals,
          score.awayGoals,
          resolved.outcome
        );
      }
    } else {
      if (data.cotacaoVencedoraId === undefined) {
        throw new AppError(
          'Informe cotacaoVencedoraId ou o placar completo.',
          422,
          'VALIDATION_ERROR'
        );
      }
      const winningOdd = eventOdds.find((o) => o.id === data.cotacaoVencedoraId);
      if (!winningOdd) {
        throw new AppError(
          'A cotação vencedora não pertence a este evento.',
          400,
          'INVALID_ODD'
        );
      }
      winningOddId = winningOdd.id;
      desfecho = inferOddOutcome(winningOdd.descricao, homeTeamName, awayTeamName);
    }

    const timestamp = nowIso();
    const basePayload: Record<string, unknown> = {
      evento_id: eventId,
      cotacao_vencedora_id: winningOddId,
      descricao,
      registrado_por: adminId,
      criado_em: timestamp,
    };

    const hasScore = score.homeGoals !== null && score.awayGoals !== null;
    const payloadWithScore = hasScore
      ? {
          ...basePayload,
          gols_mandante: score.homeGoals,
          gols_visitante: score.awayGoals,
        }
      : basePayload;

    let { data: created, error: createErr } = await supabase
      .from('resultados')
      .insert(payloadWithScore)
      .select('*')
      .single();

    if (hasScore && isMissingColumnError(createErr)) {
      const retry = await supabase
        .from('resultados')
        .insert(basePayload)
        .select('*')
        .single();
      created = retry.data;
      createErr = retry.error;
    }

    if (createErr || !created) {
      handleDbError(
        createErr ?? ({ message: 'Falha ao registrar resultado' } as PostgrestError),
        'resultados'
      );
    }

    await supabase
      .from('eventos')
      .update({ status: EventStatus.FINISHED, atualizado_em: timestamp })
      .eq('id', eventId);

    const oddIds = eventOdds.map((o) => o.id);
    if (oddIds.length > 0) {
      await supabase
        .from('cotacoes')
        .update({ status: OddStatus.CLOSED, atualizado_em: timestamp })
        .in('id', oddIds);

      const { data: pendingBets, error: betsErr } = await supabase
        .from('apostas')
        .select('*')
        .in('cotacao_id', oddIds)
        .eq('status', BetStatus.PENDING);
      if (betsErr) handleDbError(betsErr, 'apostas');

      const finTime = nowTime();
      for (const betRow of pendingBets ?? []) {
        const bet = mapBet(betRow);
        const nextStatus = resolveBetSettlementStatus({
          eventStatus: EventStatus.CLOSED,
          betOddId: bet.cotacaoId,
          winningOddId,
        });

        if (nextStatus === BetStatus.PENDING) continue;

        if (nextStatus === BetStatus.WON) {
          const premio = bet.retornoPrevisto;
          const { data: claimedBet, error: claimErr } = await supabase
            .from('apostas')
            .update({
              status: BetStatus.WON,
              retorno_final: premio,
              finalizado_em: finTime,
            })
            .eq('id', bet.id)
            .eq('status', BetStatus.PENDING)
            .select('id')
            .maybeSingle();

          if (claimErr) handleDbError(claimErr, 'apostas');
          if (!claimedBet) continue;

          const { walletId, saldoAnterior, saldoPosterior } =
            await creditWalletOptimistic(bet.usuarioId, premio);

          await insertTransaction({
            carteiraId: walletId,
            apostaId: bet.id,
            tipo: TransactionType.REWARD,
            valor: premio,
            saldoAnterior,
            saldoPosterior,
            referencia: `REWARD-EVENT-${eventId}-BET-${bet.id}`,
          });
        } else if (nextStatus === BetStatus.LOST) {
          const { error: lostErr } = await supabase
            .from('apostas')
            .update({
              status: BetStatus.LOST,
              retorno_final: 0,
              finalizado_em: finTime,
            })
            .eq('id', bet.id)
            .eq('status', BetStatus.PENDING);

          if (lostErr) handleDbError(lostErr, 'apostas');
        }
      }
    }

    const result = mapResult(created, {
      golsMandante: score.homeGoals,
      golsVisitante: score.awayGoals,
      desfecho,
    });

    await writeAuditLog({
      usuarioId: adminId,
      acao: 'REGISTER_RESULT',
      entidade: 'resultados',
      entidadeId: result.id,
      detalhes: {
        eventoId: eventId,
        cotacaoVencedoraId: winningOddId,
        golsMandante: score.homeGoals,
        golsVisitante: score.awayGoals,
        desfecho,
      },
    });

    return result;
  },
};

export const supabaseAdminService: IAdminService = {
  async getDashboard(): Promise<AdminDashboardDTO> {
    const supabase = getSupabaseClient();
    const [
      { count: totalUsuarios, error: usersErr },
      { data: events, error: eventsErr },
      { data: bets, error: betsErr },
    ] = await Promise.all([
      supabase.from('usuarios').select('id', { count: 'exact', head: true }),
      supabase.from('eventos').select('status'),
      supabase.from('apostas').select('status, valor'),
    ]);

    if (usersErr) handleDbError(usersErr, 'usuarios');
    if (eventsErr) handleDbError(eventsErr, 'eventos');
    if (betsErr) handleDbError(betsErr, 'apostas');

    const totalEventosAbertos = (events ?? []).filter(
      (e) => normalizeEventStatus(e.status) === EventStatus.OPEN
    ).length;

    const totalApostasPendentes = (bets ?? []).filter(
      (b) => normalizeBetStatus(b.status) === BetStatus.PENDING
    ).length;

    const volumeSimuladoTotal = Number(
      (bets ?? [])
        .reduce((acc, b) => acc + Number(b.valor ?? 0), 0)
        .toFixed(2)
    );

    return {
      totalUsuarios: totalUsuarios ?? 0,
      totalEventosAbertos,
      totalApostasPendentes,
      volumeSimuladoTotal,
    };
  },

  async findAllBets(): Promise<BetResponseDTO[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('apostas')
      .select('*')
      .order('id', { ascending: false });

    if (error) handleDbError(error, 'apostas');
    return (data ?? []).map(mapBet);
  },

  async findBetById(id: number): Promise<BetResponseDTO> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('apostas')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) handleDbError(error, 'apostas');
    if (!data) {
      throw new AppError('Aposta não encontrada.', 404, 'BET_NOT_FOUND');
    }
    return mapBet(data);
  },

  async findAllTransactions(): Promise<TransactionResponseDTO[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('transacoes')
      .select('*')
      .order('id', { ascending: false });

    if (error) handleDbError(error, 'transacoes');
    return (data ?? []).map(mapTransaction);
  },

  async findLogs(): Promise<AuditLogResponseDTO[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('logs')
      .select('*')
      .order('id', { ascending: false });

    if (error) handleDbError(error, 'logs');
    return (data ?? []).map(mapLog);
  },
};
