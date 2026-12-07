import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';

describe('Auth & Health (CT01 - CT04)', () => {
  it('GET /api/v1/health deve retornar 200', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('CT01 - Cadastro válido deve criar usuário com role USER e token', async () => {
    const uniqueEmail = `ct01.${Date.now()}@virtualbet.local`;
    const res = await request(app).post('/api/v1/auth/register').send({
      nome: 'Apostador CT01',
      email: uniqueEmail,
      senha: 'SenhaForte12345!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('USER');
    expect(res.body.data.user).not.toHaveProperty('senha');
    expect(res.body.data.user).not.toHaveProperty('senha_hash');
    expect(res.body.data.token).toBeTruthy();
  });

  it('Cadastro com senha menor que 12 caracteres deve retornar 422', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      nome: 'Curta',
      email: 'curta@virtualbet.local',
      senha: '123',
    });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('CT02 - Cadastro com e-mail duplicado deve retornar 409', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      nome: 'Duplicado',
      email: 'user@virtualbet.local',
      senha: 'SenhaForte12345!',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('CT03 - Login incorreto deve retornar 401 sem revelar existência do e-mail', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'user@virtualbet.local',
      senha: 'SenhaErrada123!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('INVALID_CREDENTIALS');
  });

  it('CT04 - Token expirado deve retornar 401 EXPIRED_TOKEN', async () => {
    const res = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer expired');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('EXPIRED_TOKEN');
  });

  it('POST /api/v1/auth/logout deve retornar 204', async () => {
    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', 'Bearer mock-jwt-2-USER-ACTIVE');

    expect(res.status).toBe(204);
  });
});
