import { BetStatus, EventStatus, MatchOutcome } from '../enums';
import { AppError } from '../errors/AppError';

export type { MatchOutcome };

export interface FootballScore {
  homeGoals: number | null;
  awayGoals: number | null;
}

export interface OddCandidate {
  id: number;
  eventoId: number;
  descricao: string;
}

/**
 * Normaliza texto para comparação sem acentos e em minúsculas.
 */
function normalizeLabel(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Valida o placar regulamentar (90 minutos + acréscimos).
 * Preserva 0 como valor válido e rejeita placar parcial, negativo ou não inteiro.
 */
export function validateFootballScore(
  homeGoals: number | null | undefined,
  awayGoals: number | null | undefined
): FootballScore {
  const hasHome = homeGoals !== undefined && homeGoals !== null;
  const hasAway = awayGoals !== undefined && awayGoals !== null;

  if (!hasHome && !hasAway) {
    return { homeGoals: null, awayGoals: null };
  }

  if (!hasHome || !hasAway) {
    throw new AppError(
      'Placar final inválido: informe os gols do mandante e do visitante.',
      422,
      'VALIDATION_ERROR'
    );
  }

  if (
    !Number.isInteger(homeGoals) ||
    !Number.isInteger(awayGoals) ||
    homeGoals < 0 ||
    awayGoals < 0
  ) {
    throw new AppError(
      'Placar final inválido: os gols devem ser números inteiros não negativos.',
      422,
      'VALIDATION_ERROR'
    );
  }

  return { homeGoals, awayGoals };
}

/**
 * Calcula o desfecho 1X2 a partir dos gols no tempo regulamentar.
 */
export function resolveMatchOutcome(
  homeGoals: number,
  awayGoals: number
): MatchOutcome {
  const validated = validateFootballScore(homeGoals, awayGoals);
  if (validated.homeGoals === null || validated.awayGoals === null) {
    throw new AppError('Placar final inválido.', 422, 'VALIDATION_ERROR');
  }

  if (validated.homeGoals > validated.awayGoals) return 'HOME';
  if (validated.homeGoals < validated.awayGoals) return 'AWAY';
  return 'DRAW';
}

/**
 * Extrai os nomes [mandante, visitante] do título do evento quando não houver lista explícita.
 */
export function extractTeamsFromTitle(title: string): [string | null, string | null] {
  const parts = title.split(/\s+(?:vs\.?|x)\s+/i);
  if (parts.length === 2 && parts[0].trim() && parts[1].trim()) {
    return [parts[0].trim(), parts[1].trim()];
  }
  return [null, null];
}

/**
 * Tenta inferir a seleção 1X2 (HOME, DRAW, AWAY) de uma cotação pela descrição.
 */
export function inferOddOutcome(
  oddDescription: string,
  homeTeamName: string | null,
  awayTeamName: string | null
): MatchOutcome | null {
  const desc = normalizeLabel(oddDescription);

  if (
    desc === 'x' ||
    desc === 'draw' ||
    desc === 'empate' ||
    /\bempate\b/.test(desc) ||
    /\bdraw\b/.test(desc)
  ) {
    return 'DRAW';
  }

  const homeNorm = homeTeamName ? normalizeLabel(homeTeamName) : null;
  const awayNorm = awayTeamName ? normalizeLabel(awayTeamName) : null;

  const matchesHomeName = Boolean(homeNorm && desc.includes(homeNorm));
  const matchesAwayName = Boolean(awayNorm && desc.includes(awayNorm));

  if (matchesHomeName && !matchesAwayName) return 'HOME';
  if (matchesAwayName && !matchesHomeName) return 'AWAY';

  if (
    desc === '1' ||
    desc === 'home' ||
    /\b(mandante|casa|home)\b/.test(desc)
  ) {
    return 'HOME';
  }

  if (
    desc === '2' ||
    desc === 'away' ||
    /\b(visitante|fora|away)\b/.test(desc)
  ) {
    return 'AWAY';
  }

  return null;
}

/**
 * Determina a cotação vencedora para um placar 1X2 e valida consistência caso
 * o administrador também informe explicitamente `cotacaoVencedoraId`.
 */
export function resolveWinningOddForScore(params: {
  homeGoals: number;
  awayGoals: number;
  odds: OddCandidate[];
  homeTeamName: string | null;
  awayTeamName: string | null;
  explicitWinningOddId?: number;
}): { outcome: MatchOutcome; winningOddId: number } {
  const outcome = resolveMatchOutcome(params.homeGoals, params.awayGoals);

  if (params.explicitWinningOddId !== undefined) {
    const explicitOdd = params.odds.find(
      (odd) => odd.id === params.explicitWinningOddId
    );
    if (!explicitOdd) {
      throw new AppError(
        'A cotação vencedora não pertence a este evento.',
        400,
        'INVALID_ODD'
      );
    }

    const inferred = inferOddOutcome(
      explicitOdd.descricao,
      params.homeTeamName,
      params.awayTeamName
    );
    if (inferred !== null && inferred !== outcome) {
      throw new AppError(
        `A cotação selecionada ("${explicitOdd.descricao}") diverge do placar informado (${params.homeGoals} x ${params.awayGoals}).`,
        422,
        'VALIDATION_ERROR'
      );
    }

    return { outcome, winningOddId: explicitOdd.id };
  }

  const matchingOdds = params.odds.filter(
    (odd) =>
      inferOddOutcome(odd.descricao, params.homeTeamName, params.awayTeamName) ===
      outcome
  );

  if (matchingOdds.length !== 1) {
    throw new AppError(
      'Não foi possível identificar automaticamente a cotação vencedora para o placar. Informe cotacaoVencedoraId.',
      422,
      'VALIDATION_ERROR'
    );
  }

  return { outcome, winningOddId: matchingOdds[0].id };
}

/**
 * Decide o estado final de uma aposta com base no estado do evento, placar e seleção.
 */
export function resolveBetSettlementStatus(params: {
  eventStatus: EventStatus;
  betOddId: number;
  winningOddId?: number | null;
  score?: FootballScore;
  betOutcome?: MatchOutcome | null;
}): BetStatus {
  if (params.eventStatus === EventStatus.CANCELED) {
    return BetStatus.CANCELED;
  }

  if (
    params.eventStatus !== EventStatus.CLOSED &&
    params.eventStatus !== EventStatus.FINISHED
  ) {
    return BetStatus.PENDING;
  }

  if (
    params.score &&
    (params.score.homeGoals !== null || params.score.awayGoals !== null)
  ) {
    const validated = validateFootballScore(
      params.score.homeGoals,
      params.score.awayGoals
    );
    if (
      validated.homeGoals !== null &&
      validated.awayGoals !== null &&
      params.betOutcome
    ) {
      const outcome = resolveMatchOutcome(
        validated.homeGoals,
        validated.awayGoals
      );
      return params.betOutcome === outcome ? BetStatus.WON : BetStatus.LOST;
    }
  }

  if (params.winningOddId == null) {
    throw new AppError(
      'Resultado do evento incompleto para apuração.',
      422,
      'VALIDATION_ERROR'
    );
  }

  return params.betOddId === params.winningOddId ? BetStatus.WON : BetStatus.LOST;
}

/**
 * Formata descrição padrão quando o resultado é registrado por placar sem texto customizado.
 */
export function formatScoreDescription(
  homeGoals: number,
  awayGoals: number,
  outcome: MatchOutcome
): string {
  const label =
    outcome === 'HOME'
      ? 'Vitória do mandante'
      : outcome === 'AWAY'
        ? 'Vitória do visitante'
        : 'Empate';
  return `Placar final: ${homeGoals} x ${awayGoals} (${label})`;
}
