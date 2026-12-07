import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';

const USER_TOKEN = 'Bearer mock-jwt-2-USER-ACTIVE';
const ADMIN_TOKEN = 'Bearer mock-jwt-1-ADMIN-ACTIVE';
const BLOCKED_TOKEN = 'Bearer mock-jwt-2-USER-BLOCKED';

describe('Permissions & Isolation (CT05, CT06, CT16)', () => {
  it('CT05 - Usuário comum acessando rota ADMIN deve retornar 403', async () => {
    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', USER_TOKEN);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('ACCESS_DENIED');
  });

  it('ADMIN acessando /api/v1/admin/dashboard deve retornar 200', async () => {
    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', ADMIN_TOKEN);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('CT06 - Usuário consultando transação de outro usuário deve retornar 404', async () => {
    // Cria um novo usuário (id >= 3) e tenta consultar a transação #1 (do usuário 2)
    const reg = await request(app).post('/api/v1/auth/register').send({
      nome: 'Terceiro CT06',
      email: `ct06.${Date.now()}@virtualbet.local`,
      senha: 'SenhaForte12345!',
    });

    const otherToken = `Bearer ${reg.body.data.token}`;
    const res = await request(app)
      .get('/api/v1/wallet/transactions/1')
      .set('Authorization', otherToken);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('CT16 - Conta bloqueada com token válido deve retornar 403 ACCOUNT_BLOCKED', async () => {
    const res = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', BLOCKED_TOKEN);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('ACCOUNT_BLOCKED');
  });
});
