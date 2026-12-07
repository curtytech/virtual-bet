import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';

const USER_TOKEN = 'Bearer mock-jwt-2-USER-ACTIVE';
const ADMIN_TOKEN = 'Bearer mock-jwt-1-ADMIN-ACTIVE';

describe('Bets & Wallet (CT07 - CT10, CT12, CT18, RN18)', () => {
  it('CT07 - Aposta válida com saldo suficiente deve retornar 201 e debitar carteira', async () => {
    const walletBefore = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', USER_TOKEN);

    const idemKey = `ct07-${Date.now()}`;
    const res = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '50.00',
        versao: 1,
        chave_idempotencia: idemKey,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('PENDING');

    const walletAfter = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', USER_TOKEN);

    expect(walletAfter.body.data.saldo).toBe(
      Number((walletBefore.body.data.saldo - 50).toFixed(2))
    );
  });

  it('CT12 - Requisição duplicada com mesma chave e mesmo payload retorna aposta original sem novo débito', async () => {
    const idemKey = `ct12-same-${Date.now()}`;
    const first = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '20.00',
        versao: 1,
        chave_idempotencia: idemKey,
      });

    const walletAfterFirst = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', USER_TOKEN);

    const second = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '20.00',
        versao: 1,
        chave_idempotencia: idemKey,
      });

    const walletAfterSecond = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', USER_TOKEN);

    expect(second.body.data.id).toBe(first.body.data.id);
    expect(walletAfterSecond.body.data.saldo).toBe(walletAfterFirst.body.data.saldo);
  });

  it('CT12b - Mesma chave de idempotência com payload diferente deve retornar 409', async () => {
    const idemKey = `ct12-diff-${Date.now()}`;
    await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '10.00',
        versao: 1,
        chave_idempotencia: idemKey,
      });

    const conflict = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '25.00',
        versao: 1,
        chave_idempotencia: idemKey,
      });

    expect(conflict.status).toBe(409);
    expect(conflict.body.error).toBe('DUPLICATE_TRANSACTION');
  });

  it('CT08 - Aposta sem saldo suficiente deve retornar 422 INSUFFICIENT_BALANCE', async () => {
    const res = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '999999.00',
        versao: 1,
        chave_idempotencia: `ct08-${Date.now()}`,
      });

    expect(res.status).toBe(422);
    expect(res.body.error).toBe('INSUFFICIENT_BALANCE');
  });

  it('CT10 - Aposta com valor negativo deve retornar 422 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '-10.00',
        versao: 1,
        chave_idempotencia: `ct10-${Date.now()}`,
      });

    expect(res.status).toBe(422);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('CT18 - Cotação com versão desatualizada deve retornar 409 ODD_CHANGED', async () => {
    const res = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', USER_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '15.00',
        versao: 99,
        chave_idempotencia: `ct18-${Date.now()}`,
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('ODD_CHANGED');
  });

  it('RN18 - Administrador não pode registrar apostas (403)', async () => {
    const res = await request(app)
      .post('/api/v1/bets')
      .set('Authorization', ADMIN_TOKEN)
      .send({
        cotacao_id: 1,
        valor: '10.00',
        versao: 1,
        chave_idempotencia: `rn18-${Date.now()}`,
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('ACCESS_DENIED');
  });
});
