import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';

const ADMIN_TOKEN = 'Bearer mock-jwt-1-ADMIN-ACTIVE';
const USER_TOKEN = 'Bearer mock-jwt-2-USER-ACTIVE';

describe('Events, Odds & Results (CT09, CT13, CT14)', () => {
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
    const first = await request(app)
      .post(`/api/v1/events/${eventId}/result`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ cotacaoVencedoraId: 1, descricao: 'Resultado oficial' });

    expect(first.status).toBe(201);

    const second = await request(app)
      .post(`/api/v1/events/${eventId}/result`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ cotacaoVencedoraId: 1, descricao: 'Duplicado' });

    expect(second.status).toBe(409);
  });

  it('CT14 - Cancelamento de evento deve atualizar status para CANCELED', async () => {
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
    const cancelRes = await request(app)
      .post(`/api/v1/events/${eventId}/cancel`)
      .set('Authorization', ADMIN_TOKEN);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('CANCELED');
  });
});
