# Backend — Plataforma BET Simulada v1.0

Camada de APIs REST implementada em Node.js + TypeScript + Express, estruturada para funcionar de forma independente com mocks em memória enquanto `Database (BE02)` e `Auth JWT real (BE03)` são integrados pelo restante da equipe.

## Como executar

```bash
cd backend
npm install
npm run dev
```

- API Base: `http://localhost:3000/api/v1`
- Health Check: `http://localhost:3000/api/v1/health`
- Swagger UI: `http://localhost:3000/docs`

## Usuários de demonstração (Mocks em memória)

- **ADMIN:** `admin@virtualbet.local` / `AdminPassword123!`
- **USER:** `user@virtualbet.local` / `UserPassword123!` (saldo inicial: `1000.00` pontos virtuais)

## Como integrar os Services reais depois

1. Substitua os exports em `src/services/index.ts` pelas implementações reais que seguem as interfaces de `src/services/interfaces.ts`.
2. Substitua `src/middlewares/auth.middleware.ts` pela validação JWT + sessão no banco (`BE03`).
