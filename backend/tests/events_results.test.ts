import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { BetStatus, EventStatus } from '../src/enums';
import {
  resolveBetSettlementStatus,
  resolveMatchOutcome,
  validateFootballScore,
} from '../src/services/betResult.service';
import { app } from '../src/app';

const ADMIN_TOKEN = 'Bearer mock-jwt-1-ADMIN-ACTIVE';
const USER_TOKEN = 'Bearer mock-jwt-2-USER-ACTIVE';

describe('Events, Odds & Results (CT09, CT13, CT14 & Apuração 1X2)', () => {
  it('CT09 - Aposta em evento fechado deve retornar 409 EVENT_CLOSED', async () => {
    const createdEvent = await request(app)
      .post('/api/v1/events')
      .set('Authorization', ADMIN_TOKEN)
      .send({
        categoriaId: 1,
        titulo: 'Evento Fechado CT09',
        dataInicio: '2026-12-25T18:00:00.000Z',
        participanteIds: [1, 2],
        status: 'CLOSED',
      });

    const eventId = createdEvent.body.data.id;
    const createdOdd = await request(app)
      .post(`/api/v1/events/${eventId}/odds`)
      .set('Authorization', ADMIN_TOKEN)
      .send({
        descricao: 'Vitória Alpha',
        odd: '1.85',
        status: 'ACTIVE',
      });

    const res = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: createdOdd.body.data.id,
        valor: '10.00',
        versao: 1,
        chave_idempotencia: `ct09-${Date.now()}`,
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('EVENT_CLOSED');
  });

  it('CT13 - Registrar resultado duas vezes no mesmo evento deve retornar 409', async () => {
    const createdEvent = await request(app)
      .post('/api/v1/events')
      .set('Authorization', ADMIN_TOKEN)
      .send({
        categoriaId: 1,
        titulo: 'Evento Resultado CT13',
        dataInicio: '2026-12-25T18:00:00.000Z',
        participanteIds: [1, 2],
        status: 'CLOSED',
      });

    const eventId = createdEvent.body.data.id;
    const createdOdd = await request(app)
      .post(`/api/v1/events/${eventId}/odds`)
      .set('Authorization', ADMIN_TOKEN)
      .send({
        descricao: 'Vitória Time Alpha',
        odd: '2.00',
        status: 'ACTIVE',
      });

    const oddId = createdOdd.body.data.id;
    const first = await request(app)
      .post(`/api/v1/events/${eventId}/result`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ cotacaoVencedoraId: oddId, descricao: 'Resultado oficial' });

    expect(first.status).toBe(201);

    const second = await request(app)
      .post(`/api/v1/events/${eventId}/result`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ cotacaoVencedoraId: oddId, descricao: 'Duplicado' });

    expect(second.status).toBe(409);
  });

  it('CT14 - Cancelamento de evento deve atualizar status para CANCELED e reembolsar apostas', async () => {
    const walletBefore = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', USER_TOKEN);

    const createdEvent = await request(app)
      .post('/api/v1/events')
      .set('Authorization', ADMIN_TOKEN)
      .send({
        categoriaId: 1,
        titulo: 'Evento Cancelado CT14',
        dataInicio: '2026-12-25T18:00:00.000Z',
        participanteIds: [1, 2],
        status: 'OPEN',
      });

    const eventId = createdEvent.body.data.id;
    const createdOdd = await request(app)
      .post(`/api/v1/events/${eventId}/odds`)
      .set('Authorization', ADMIN_TOKEN)
      .send({
        descricao: 'Vitória Time Alpha',
        odd: '2.00',
        status: 'ACTIVE',
      });

    const betRes = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: createdOdd.body.data.id,
        valor: '30.00',
        versao: 1,
        chave_idempotencia: `ct14-${Date.now()}`,
      });

    expect(betRes.status).toBe(201);

    const cancelRes = await request(app)
      .post(`/api/v1/events/${eventId}/cancel`)
      .set('Authorization', ADMIN_TOKEN);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('CANCELED');

    const betAfter = await request(app)
      .get(`/api/v1/bets/${betRes.body.data.id}`)
      .set('Authorization', USER_TOKEN);
    expect(betAfter.body.data.status).toBe('CANCELED');

    const walletAfter = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', USER_TOKEN);
    expect(walletAfter.body.data.saldo).toBe(walletBefore.body.data.saldo);
  });

  it('Apuração 1X2 pura cobre 0x0, 1x0, 0x2, PENDING, CANCELED e erros de placar', () => {
    expect(resolveMatchOutcome(0, 0)).toBe('DRAW');
    expect(resolveMatchOutcome(1, 0)).toBe('HOME');
    expect(resolveMatchOutcome(0, 2)).toBe('AWAY');

    expect(
      resolveBetSettlementStatus({
        eventStatus: EventStatus.FINISHED,
        betOddId: 1,
        score: { homeGoals: 0, awayGoals: 0 },
        betOutcome: 'DRAW',
      })
    ).toBe(BetStatus.WON);

    expect(
      resolveBetSettlementStatus({
        eventStatus: EventStatus.FINISHED,
        betOddId: 1,
        score: { homeGoals: 0, awayGoals: 0 },
        betOutcome: 'HOME',
      })
    ).toBe(BetStatus.LOST);

    expect(
      resolveBetSettlementStatus({
        eventStatus: EventStatus.OPEN,
        betOddId: 1,
        score: { homeGoals: 2, awayGoals: 0 },
        betOutcome: 'HOME',
      })
    ).toBe(BetStatus.PENDING);

    expect(
      resolveBetSettlementStatus({
        eventStatus: EventStatus.CANCELED,
        betOddId: 1,
      })
    ).toBe(BetStatus.CANCELED);

    expect(() => validateFootballScore(null, 1)).toThrow();
    expect(() => validateFootballScore(-1, 0)).toThrow();
    expect(() => validateFootballScore(1.5, 0)).toThrow();
  });

  it('Apuração via API por placar 0 x 0 preserva zeros, premia DRAW e marca HOME como LOST', async () => {
    const createdEvent = await request(app)
      .post('/api/v1/events')
      .set('Authorization', ADMIN_TOKEN)
      .send({
        categoriaId: 1,
        titulo: 'Time Alpha vs Time Beta',
        dataInicio: '2026-12-25T18:00:00.000Z',
        participanteIds: [1, 2],
        status: 'OPEN',
      });
    const eventId = createdEvent.body.data.id;

    const oddHome = await request(app)
      .post(`/api/v1/events/${eventId}/odds`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ descricao: 'Vitória Time Alpha', odd: '2.10', status: 'ACTIVE' });

    const oddDraw = await request(app)
      .post(`/api/v1/events/${eventId}/odds`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ descricao: 'Empate', odd: '3.00', status: 'ACTIVE' });

    const betHome = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: oddHome.body.data.id,
        valor: '10.00',
        versao: 1,
        chave_idempotencia: `home-0x0-${Date.now()}`,
      });

    const betDraw = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: oddDraw.body.data.id,
        valor: '10.00',
        versao: 1,
        chave_idempotencia: `draw-0x0-${Date.now()}`,
      });

    // Não permite apurar evento ainda OPEN
    const premature = await request(app)
      .post(`/api/v1/events/${eventId}/result`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ golsMandante: 0, golsVisitante: 0 });
    expect(premature.status).toBe(409);

    await request(app)
      .patch(`/api/v1/events/${eventId}/status`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ status: 'CLOSED' });

    const walletBeforeResult = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', USER_TOKEN);

    const resultRes = await request(app)
      .post(`/api/v1/events/${eventId}/result`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ golsMandante: 0, golsVisitante: 0 });

    expect(resultRes.status).toBe(201);
    expect(resultRes.body.data.golsMandante).toBe(0);
    expect(resultRes.body.data.golsVisitante).toBe(0);
    expect(resultRes.body.data.desfecho).toBe('DRAW');
    expect(resultRes.body.data.cotacaoVencedoraId).toBe(oddDraw.body.data.id);

    const betHomeAfter = await request(app)
      .get(`/api/v1/bets/${betHome.body.data.id}`)
      .set('Authorization', USER_TOKEN);
    expect(betHomeAfter.body.data.status).toBe('LOST');
    expect(betHomeAfter.body.data.retornoFinal).toBe(0);
    expect(betHomeAfter.body.data.golsMandante).toBe(0);
    expect(betHomeAfter.body.data.golsVisitante).toBe(0);

    const betDrawAfter = await request(app)
      .get(`/api/v1/bets/${betDraw.body.data.id}`)
      .set('Authorization', USER_TOKEN);
    expect(betDrawAfter.body.data.status).toBe('WON');
    expect(betDrawAfter.body.data.retornoFinal).toBe(30);

    const walletAfterResult = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', USER_TOKEN);
    expect(walletAfterResult.body.data.saldo).toBe(
      Number((walletBeforeResult.body.data.saldo + 30).toFixed(2))
    );
  });

  it('Rejeita placar incompleto (null) ou gols negativos com 422', async () => {
    const createdEvent = await request(app)
      .post('/api/v1/events')
      .set('Authorization', ADMIN_TOKEN)
      .send({
        categoriaId: 1,
        titulo: 'Time Alpha vs Time Beta',
        dataInicio: '2026-12-25T18:00:00.000Z',
        participanteIds: [1, 2],
        status: 'CLOSED',
      });
    const eventId = createdEvent.body.data.id;

    const incomplete = await request(app)
      .post(`/api/v1/events/${eventId}/result`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ golsMandante: null, golsVisitante: 1 });
    expect(incomplete.status).toBe(422);

    const negative = await request(app)
      .post(`/api/v1/events/${eventId}/result`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ golsMandante: -1, golsVisitante: 0 });
    expect(negative.status).toBe(422);
  });
});
