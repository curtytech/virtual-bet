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
  OddStatus,
  Role,
  TransactionType,
  UserStatus,
} from '../../enums';
import { AppError } from '../../errors/AppError';
import {
  extractTeamsFromTitle,
  formatScoreDescription,
  inferOddOutcome,
  resolveBetSettlementStatus,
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

const now = () => new Date().toISOString();

interface MockUserRecord extends UserResponseDTO {
  senha: string;
}

const users: MockUserRecord[] = [
  {
    id: 1,
    nome: 'Admin Sistema',
    email: 'admin@virtualbet.local',
    senha: 'AdminPassword123!',
    role: Role.ADMIN,
    status: UserStatus.ACTIVE,
    criadoEm: now(),
    atualizadoEm: now(),
  },
  {
    id: 2,
    nome: 'Usuário Teste',
    email: 'user@virtualbet.local',
    senha: 'UserPassword123!',
    role: Role.USER,
    status: UserStatus.ACTIVE,
    criadoEm: now(),
    atualizadoEm: now(),
  },
];

const wallets: WalletResponseDTO[] = [
  {
    id: 1,
    usuarioId: 2,
    saldo: 1000,
    criadoEm: now(),
    atualizadoEm: now(),
  },
];

const transactions: TransactionResponseDTO[] = [
  {
    id: 1,
    carteiraId: 1,
    apostaId: null,
    tipo: TransactionType.INITIAL_CREDIT,
    valor: 1000,
    saldoAnterior: 0,
    saldoPosterior: 1000,
    referencia: 'INIT-USER-2',
    criadoEm: now(),
  },
];

const categories: CategoryResponseDTO[] = [
  {
    id: 1,
    nome: 'Futebol',
    descricao: 'Campeonatos simulados de futebol',
    ativo: true,
    criadoEm: now(),
  },
];

const participants: ParticipantResponseDTO[] = [
  { id: 1, categoriaId: 1, nome: 'Time Alpha', ativo: true, criadoEm: now() },
  { id: 2, categoriaId: 1, nome: 'Time Beta', ativo: true, criadoEm: now() },
];

const events: EventResponseDTO[] = [
  {
    id: 1,
    categoriaId: 1,
    titulo: 'Time Alpha vs Time Beta',
    descricao: 'Partida de demonstração',
    dataInicio: new Date(Date.now() + 86400000).toISOString(),
    status: EventStatus.OPEN,
    participanteIds: [1, 2],
    criadoEm: now(),
    atualizadoEm: now(),
  },
];

const odds: OddResponseDTO[] = [
  {
    id: 1,
    eventoId: 1,
    descricao: 'Vitória Time Alpha',
    odd: 2.1,
    versao: 1,
    status: OddStatus.ACTIVE,
    criadoEm: now(),
    atualizadoEm: now(),
  },
  {
    id: 2,
    eventoId: 1,
    descricao: 'Empate',
    odd: 3.2,
    versao: 1,
    status: OddStatus.ACTIVE,
    criadoEm: now(),
    atualizadoEm: now(),
  },
];

const bets: BetResponseDTO[] = [];
const results: ResultResponseDTO[] = [];
const logs: AuditLogResponseDTO[] = [];

function toPublicUser(u: MockUserRecord): UserResponseDTO {
  const { senha: _ignored, ...publicUser } = u;
  return publicUser;
}

export const mockAuthService: IAuthService = {
  async register(data: CreateUserDTO): Promise<AuthResponseDTO> {
    if (users.some((u) => u.email.toLowerCase() === data.email.toLowerCase())) {
      throw new AppError('E-mail já cadastrado.', 409, 'EMAIL_ALREADY_EXISTS');
    }
    const id = users.length + 1;
    const timestamp = now();
    const record: MockUserRecord = {
      id,
      nome: data.nome,
      email: data.email,
      senha: data.senha,
      role: Role.USER,
      status: UserStatus.ACTIVE,
      criadoEm: timestamp,
      atualizadoEm: timestamp,
    };
    users.push(record);
    const walletId = wallets.length + 1;
    wallets.push({
      id: walletId,
      usuarioId: id,
      saldo: 1000,
      criadoEm: timestamp,
      atualizadoEm: timestamp,
    });
    transactions.push({
      id: transactions.length + 1,
      carteiraId: walletId,
      apostaId: null,
      tipo: TransactionType.INITIAL_CREDIT,
      valor: 1000,
      saldoAnterior: 0,
      saldoPosterior: 1000,
      referencia: `INIT-USER-${id}`,
      criadoEm: timestamp,
    });
    return {
      user: toPublicUser(record),
      token: `mock-jwt-${record.id}-${record.role}-${record.status}`,
    };
  },

  async login(data: LoginDTO): Promise<AuthResponseDTO> {
    const user = users.find(
      (u) => u.email.toLowerCase() === data.email.toLowerCase()
    );
    if (!user || user.senha !== data.senha) {
      throw new AppError('Credenciais inválidas.', 401, 'INVALID_CREDENTIALS');
    }
    if (user.status === UserStatus.BLOCKED) {
      throw new AppError('Conta bloqueada.', 403, 'ACCOUNT_BLOCKED');
    }
    return {
      user: toPublicUser(user),
      token: `mock-jwt-${user.id}-${user.role}-${user.status}`,
    };
  },

  async logout(_sessionId: string): Promise<void> {
    return;
  },
};

export const mockUserService: IUserService = {
  async findMe(userId: number): Promise<UserResponseDTO> {
    const user = users.find((u) => u.id === userId);
    if (!user) throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    return toPublicUser(user);
  },

  async updateMe(userId: number, data: UpdateUserDTO): Promise<UserResponseDTO> {
    const user = users.find((u) => u.id === userId);
    if (!user) throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    if (
      data.email &&
      users.some((u) => u.id !== userId && u.email === data.email)
    ) {
      throw new AppError('E-mail já cadastrado.', 409, 'EMAIL_ALREADY_EXISTS');
    }
    if (data.nome !== undefined) user.nome = data.nome;
    if (data.email !== undefined) user.email = data.email;
    user.atualizadoEm = now();
    return toPublicUser(user);
  },

  async updatePassword(userId: number, data: UpdatePasswordDTO): Promise<void> {
    const user = users.find((u) => u.id === userId);
    if (!user) throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    if (user.senha !== data.senhaAtual) {
      throw new AppError('Senha atual incorreta.', 401, 'INVALID_CREDENTIALS');
    }
    user.senha = data.novaSenha;
    user.atualizadoEm = now();
  },

  async findAll(): Promise<UserResponseDTO[]> {
    return users.map(toPublicUser);
  },

  async findById(id: number): Promise<UserResponseDTO> {
    const user = users.find((u) => u.id === id);
    if (!user) throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    return toPublicUser(user);
  },

  async changeStatus(
    id: number,
    data: UpdateUserStatusDTO
  ): Promise<UserResponseDTO> {
    const user = users.find((u) => u.id === id);
    if (!user) throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    user.status = data.status;
    user.atualizadoEm = now();
    return toPublicUser(user);
  },
};

export const mockCategoryService: ICategoryService = {
  async findAll() {
    return categories;
  },
  async findById(id) {
    const cat = categories.find((c) => c.id === id);
    if (!cat) throw new AppError('Categoria não encontrada.', 404, 'NOT_FOUND');
    return cat;
  },
  async create(data: CreateCategoryDTO) {
    const item: CategoryResponseDTO = {
      id: categories.length + 1,
      nome: data.nome,
      descricao: data.descricao ?? null,
      ativo: data.ativo ?? true,
      criadoEm: now(),
    };
    categories.push(item);
    return item;
  },
  async update(id: number, data: UpdateCategoryDTO) {
    const cat = await this.findById(id);
    if (data.nome !== undefined) cat.nome = data.nome;
    if (data.descricao !== undefined) cat.descricao = data.descricao;
    if (data.ativo !== undefined) cat.ativo = data.ativo;
    return cat;
  },
  async remove(id: number) {
    const cat = await this.findById(id);
    cat.ativo = false;
  },
};

export const mockParticipantService: IParticipantService = {
  async findAll() {
    return participants;
  },
  async findById(id) {
    const item = participants.find((p) => p.id === id);
    if (!item) throw new AppError('Participante não encontrado.', 404, 'NOT_FOUND');
    return item;
  },
  async create(data: CreateParticipantDTO) {
    const item: ParticipantResponseDTO = {
      id: participants.length + 1,
      categoriaId: data.categoriaId,
      nome: data.nome,
      ativo: data.ativo ?? true,
      criadoEm: now(),
    };
    participants.push(item);
    return item;
  },
  async update(id: number, data: UpdateParticipantDTO) {
    const item = await this.findById(id);
    if (data.categoriaId !== undefined) item.categoriaId = data.categoriaId;
    if (data.nome !== undefined) item.nome = data.nome;
    if (data.ativo !== undefined) item.ativo = data.ativo;
    return item;
  },
  async remove(id: number) {
    const item = await this.findById(id);
    item.ativo = false;
  },
};

export const mockEventService: IEventService = {
  async findAll() {
    return events;
  },
  async findById(id) {
    const item = events.find((e) => e.id === id);
    if (!item) throw new AppError('Evento não encontrado.', 404, 'NOT_FOUND');
    return item;
  },
  async create(data: CreateEventDTO) {
    const item: EventResponseDTO = {
      id: events.length + 1,
      categoriaId: data.categoriaId,
      titulo: data.titulo,
      descricao: data.descricao ?? null,
      dataInicio: data.dataInicio,
      status: data.status ?? EventStatus.SCHEDULED,
      participanteIds: data.participanteIds,
      criadoEm: now(),
      atualizadoEm: now(),
    };
    events.push(item);
    return item;
  },
  async update(id: number, data: UpdateEventDTO) {
    const item = await this.findById(id);
    if (data.categoriaId !== undefined) item.categoriaId = data.categoriaId;
    if (data.titulo !== undefined) item.titulo = data.titulo;
    if (data.descricao !== undefined) item.descricao = data.descricao;
    if (data.dataInicio !== undefined) item.dataInicio = data.dataInicio;
    if (data.participanteIds !== undefined)
      item.participanteIds = data.participanteIds;
    item.atualizadoEm = now();
    return item;
  },
  async changeStatus(id: number, data: UpdateEventStatusDTO) {
    const item = await this.findById(id);
    item.status = data.status;
    item.atualizadoEm = now();
    return item;
  },
  async cancel(id: number, adminId: number) {
    const item = await this.findById(id);
    if (item.status === EventStatus.FINISHED) {
      throw new AppError(
        'Evento finalizado não pode ser cancelado.',
        409,
        'CONFLICT'
      );
    }
    item.status = EventStatus.CANCELED;
    item.atualizadoEm = now();

    const eventOddIds = new Set(
      odds.filter((o) => o.eventoId === id).map((o) => o.id)
    );
    for (const odd of odds) {
      if (odd.eventoId === id) {
        odd.status = OddStatus.CLOSED;
        odd.atualizadoEm = now();
      }
    }

    for (const bet of bets) {
      if (eventOddIds.has(bet.cotacaoId) && bet.status === BetStatus.PENDING) {
        const nextStatus = resolveBetSettlementStatus({
          eventStatus: EventStatus.CANCELED,
          betOddId: bet.cotacaoId,
        });
        if (nextStatus !== BetStatus.CANCELED) continue;

        const wallet = wallets.find((w) => w.usuarioId === bet.usuarioId);
        if (wallet) {
          const saldoAnterior = wallet.saldo;
          const saldoPosterior = Number((saldoAnterior + bet.valor).toFixed(2));
          wallet.saldo = saldoPosterior;
          wallet.atualizadoEm = now();
          transactions.push({
            id: transactions.length + 1,
            carteiraId: wallet.id,
            apostaId: bet.id,
            tipo: TransactionType.REFUND,
            valor: bet.valor,
            saldoAnterior,
            saldoPosterior,
            referencia: `REFUND-EVENT-${id}-BET-${bet.id}`,
            criadoEm: now(),
          });
        }
        bet.status = BetStatus.CANCELED;
        bet.retornoFinal = bet.valor;
        bet.finalizadoEm = now();
      }
    }

    logs.push({
      id: logs.length + 1,
      usuarioId: adminId,
      acao: 'CANCEL_EVENT',
      entidade: 'eventos',
      entidadeId: id,
      detalhes: { motivo: 'Cancelamento administrativo (mock)' },
      criadoEm: now(),
    });
    return item;
  },
  async remove(id: number) {
    const item = await this.findById(id);
    item.status = EventStatus.CANCELED;
    item.atualizadoEm = now();
  },
};

export const mockOddService: IOddService = {
  async findByEventId(eventId: number) {
    return odds.filter((o) => o.eventoId === eventId);
  },
  async findById(id: number) {
    const item = odds.find((o) => o.id === id);
    if (!item) throw new AppError('Cotação não encontrada.', 404, 'INVALID_ODD');
    return item;
  },
  async create(eventId: number, data: CreateOddDTO) {
    const item: OddResponseDTO = {
      id: odds.length + 1,
      eventoId: eventId,
      descricao: data.descricao,
      odd: Number(data.odd),
      versao: 1,
      status: data.status ?? OddStatus.ACTIVE,
      criadoEm: now(),
      atualizadoEm: now(),
    };
    odds.push(item);
    return item;
  },
  async update(id: number, data: UpdateOddDTO) {
    const item = await this.findById(id);
    if (data.descricao !== undefined) item.descricao = data.descricao;
    if (data.odd !== undefined) {
      item.odd = Number(data.odd);
      item.versao += 1;
    }
    item.atualizadoEm = now();
    return item;
  },
  async changeStatus(id: number, data: UpdateOddStatusDTO) {
    const item = await this.findById(id);
    item.status = data.status;
    item.atualizadoEm = now();
    return item;
  },
  async remove(id: number) {
    const item = await this.findById(id);
    item.status = OddStatus.CLOSED;
    item.atualizadoEm = now();
  },
};

export const mockWalletService: IWalletService = {
  async findByUserId(userId: number) {
    const wallet = wallets.find((w) => w.usuarioId === userId);
    if (!wallet) throw new AppError('Carteira não encontrada.', 404, 'NOT_FOUND');
    return wallet;
  },
  async findTransactions(userId: number) {
    const wallet = await this.findByUserId(userId);
    return transactions.filter((t) => t.carteiraId === wallet.id);
  },
  async findTransactionById(userId: number, transactionId: number) {
    const wallet = await this.findByUserId(userId);
    const tx = transactions.find(
      (t) => t.id === transactionId && t.carteiraId === wallet.id
    );
    if (!tx) throw new AppError('Transação não encontrada.', 404, 'NOT_FOUND');
    return tx;
  },
};

export const mockBetService: IBetService = {
  async create(userId: number, data: CreateBetDTO) {
    const valorNum = Number(data.valor);

    const existing = bets.find(
      (b) =>
        b.usuarioId === userId &&
        b.chaveIdempotencia === data.chave_idempotencia
    );
    if (existing) {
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

    const odd = odds.find((o) => o.id === data.cotacao_id);
    if (!odd || odd.status !== OddStatus.ACTIVE) {
      throw new AppError('Cotação inválida ou indisponível.', 409, 'INVALID_ODD');
    }

    if (odd.versao !== data.versao) {
      throw new AppError(
        'A cotação foi alterada. Confirme o novo valor.',
        409,
        'ODD_CHANGED'
      );
    }

    const event = events.find((e) => e.id === odd.eventoId);
    if (!event || event.status !== EventStatus.OPEN) {
      throw new AppError('Evento não está aberto para apostas.', 409, 'EVENT_CLOSED');
    }

    const wallet = await mockWalletService.findByUserId(userId);
    if (wallet.saldo < valorNum) {
      throw new AppError(
        'Saldo virtual insuficiente.',
        422,
        'INSUFFICIENT_BALANCE'
      );
    }

    const saldoAnterior = wallet.saldo;
    const saldoPosterior = Number((saldoAnterior - valorNum).toFixed(2));
    wallet.saldo = saldoPosterior;
    wallet.atualizadoEm = now();

    const bet: BetResponseDTO = {
      id: bets.length + 1,
      usuarioId: userId,
      cotacaoId: odd.id,
      valor: valorNum,
      oddRegistrada: odd.odd,
      retornoPrevisto: Number((valorNum * odd.odd).toFixed(2)),
      retornoFinal: null,
      status: BetStatus.PENDING,
      chaveIdempotencia: data.chave_idempotencia,
      criadoEm: now(),
      finalizadoEm: null,
    };
    bets.push(bet);

    transactions.push({
      id: transactions.length + 1,
      carteiraId: wallet.id,
      apostaId: bet.id,
      tipo: TransactionType.BET,
      valor: valorNum,
      saldoAnterior,
      saldoPosterior,
      referencia: `BET-${bet.id}-${data.chave_idempotencia}`,
      criadoEm: now(),
    });

    return bet;
  },

  async findAllByUser(userId: number) {
    return bets
      .filter((b) => b.usuarioId === userId)
      .map((b) => {
        const odd = odds.find((o) => o.id === b.cotacaoId);
        const result = odd
          ? results.find((r) => r.eventoId === odd.eventoId)
          : undefined;
        return {
          ...b,
          golsMandante: result?.golsMandante ?? null,
          golsVisitante: result?.golsVisitante ?? null,
        };
      });
  },

  async findByIdForUser(userId: number, betId: number) {
    const bet = bets.find((b) => b.id === betId && b.usuarioId === userId);
    if (!bet) throw new AppError('Aposta não encontrada.', 404, 'BET_NOT_FOUND');
    const odd = odds.find((o) => o.id === bet.cotacaoId);
    const result = odd
      ? results.find((r) => r.eventoId === odd.eventoId)
      : undefined;
    return {
      ...bet,
      golsMandante: result?.golsMandante ?? null,
      golsVisitante: result?.golsVisitante ?? null,
    };
  },
};

export const mockResultService: IResultService = {
  async findByEventId(eventId: number) {
    const res = results.find((r) => r.eventoId === eventId);
    if (!res) throw new AppError('Resultado não encontrado.', 404, 'NOT_FOUND');
    return res;
  },
  async create(eventId: number, adminId: number, data: CreateResultDTO) {
    if (results.some((r) => r.eventoId === eventId)) {
      throw new AppError('Resultado já registrado para este evento.', 409, 'CONFLICT');
    }
    const event = await mockEventService.findById(eventId);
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
    const eventOdds = odds.filter((o) => o.eventoId === eventId);
    const [titleHome, titleAway] = extractTeamsFromTitle(event.titulo);
    const homeParticipant = participants.find(
      (p) => p.id === event.participanteIds[0]
    );
    const awayParticipant = participants.find(
      (p) => p.id === event.participanteIds[1]
    );
    const homeTeamName = homeParticipant?.nome ?? titleHome;
    const awayTeamName = awayParticipant?.nome ?? titleAway;

    let winningOddId: number;
    let desfecho: ResultResponseDTO['desfecho'] = null;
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

    const timestamp = now();
    const result: ResultResponseDTO = {
      id: results.length + 1,
      eventoId: eventId,
      cotacaoVencedoraId: winningOddId,
      golsMandante: score.homeGoals,
      golsVisitante: score.awayGoals,
      desfecho,
      descricao,
      registradoPor: adminId,
      criadoEm: timestamp,
    };
    results.push(result);

    event.status = EventStatus.FINISHED;
    event.atualizadoEm = timestamp;

    const eventOddIds = new Set<number>();
    for (const odd of eventOdds) {
      odd.status = OddStatus.CLOSED;
      odd.atualizadoEm = timestamp;
      eventOddIds.add(odd.id);
    }

    for (const bet of bets) {
      if (!eventOddIds.has(bet.cotacaoId) || bet.status !== BetStatus.PENDING) {
        continue;
      }

      const nextStatus = resolveBetSettlementStatus({
        eventStatus: EventStatus.CLOSED,
        betOddId: bet.cotacaoId,
        winningOddId,
      });

      if (nextStatus === BetStatus.WON) {
        const wallet = wallets.find((w) => w.usuarioId === bet.usuarioId);
        if (wallet) {
          const saldoAnterior = wallet.saldo;
          const premio = bet.retornoPrevisto;
          const saldoPosterior = Number((saldoAnterior + premio).toFixed(2));
          wallet.saldo = saldoPosterior;
          wallet.atualizadoEm = timestamp;

          transactions.push({
            id: transactions.length + 1,
            carteiraId: wallet.id,
            apostaId: bet.id,
            tipo: TransactionType.REWARD,
            valor: premio,
            saldoAnterior,
            saldoPosterior,
            referencia: `REWARD-EVENT-${eventId}-BET-${bet.id}`,
            criadoEm: timestamp,
          });
        }
        bet.status = BetStatus.WON;
        bet.retornoFinal = bet.retornoPrevisto;
        bet.finalizadoEm = timestamp;
      } else if (nextStatus === BetStatus.LOST) {
        bet.status = BetStatus.LOST;
        bet.retornoFinal = 0;
        bet.finalizadoEm = timestamp;
      }
    }

    logs.push({
      id: logs.length + 1,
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
      criadoEm: timestamp,
    });

    return result;
  },
};

export const mockAdminService: IAdminService = {
  async getDashboard(): Promise<AdminDashboardDTO> {
    return {
      totalUsuarios: users.length,
      totalEventosAbertos: events.filter((e) => e.status === EventStatus.OPEN)
        .length,
      totalApostasPendentes: bets.filter((b) => b.status === BetStatus.PENDING)
        .length,
      volumeSimuladoTotal: bets.reduce((acc, b) => acc + b.valor, 0),
    };
  },
  async findAllBets() {
    return bets;
  },
  async findBetById(id: number) {
    const bet = bets.find((b) => b.id === id);
    if (!bet) throw new AppError('Aposta não encontrada.', 404, 'BET_NOT_FOUND');
    return bet;
  },
  async findAllTransactions() {
    return transactions;
  },
  async findLogs() {
    return logs;
  },
};
