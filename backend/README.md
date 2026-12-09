# Backend — Plataforma BET Simulada v1.0

Camada de APIs REST implementada em Node.js + TypeScript + Express, integrada ao **Supabase** (via HTTPS / `@supabase/supabase-js`) com autenticação JWT + sessões no banco.

## Como executar na sua máquina (após clonar)

```bash
cd backend
npm install
```

1. **Crie o `.env` local** a partir do modelo:
   - PowerShell: `Copy-Item .env.example .env`
   - Bash/Linux/macOS: `cp .env.example .env`
2. **Preencha as chaves no `backend/.env`:**
   - `SUPABASE_URL`: URL do projeto no Supabase
   - `SUPABASE_SERVICE_ROLE_KEY`: chave secreta do servidor (**Project Settings → API Keys → Secret keys (`sb_secret_...`)** ou `service_role` na aba *Legacy*)
   - `JWT_SECRET`: segredo local para assinar os tokens JWT
   - *(Opcional)* `DATABASE_URL`: usada apenas se quiser conexão PostgreSQL direta (porta `5432`); se a senha tiver `@`, codifique como `%40`.
3. **Teste a conexão com o Supabase:**
   ```bash
   npm run db:check
   ```
4. **Suba o servidor em modo desenvolvimento:**
   ```bash
   npm run dev
   ```

> **Windows (PowerShell):** se `npm` for bloqueado pela política de scripts (`npm.ps1`), use `npm.cmd` (ex.: `npm.cmd install`, `npm.cmd run db:check`, `npm.cmd run dev`).

> **Segurança:** o `.env` está no `.gitignore` e **nunca** deve ser enviado ao Git. A chave `SUPABASE_SERVICE_ROLE_KEY` (`sb_secret_...`) deve ficar **somente no backend** — nunca no frontend.

## Scripts úteis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Sobe o servidor com reload automático (`http://localhost:3000`) |
| `npm run db:check` | Testa a conexão com o Supabase e lista as tabelas encontradas |
| `npm run typecheck` | Valida tipos TypeScript sem gerar arquivos |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm test` | Executa a suíte Vitest (isolada com mocks em memória) |

## Endpoints principais

- API Base: `http://localhost:3000/api/v1`
- Health Check (valida conexão com o Supabase): `http://localhost:3000/api/v1/health`
- Swagger UI: `http://localhost:3000/docs`
- OpenAPI JSON: `http://localhost:3000/docs.json`

## Modo Mocks (sem `.env` ou testes automatizados)

- Ao rodar `npm test` (`NODE_ENV=test`) ou iniciar sem `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`, o backend faz fallback automático para os mocks em memória (`src/services/mocks/mockServices.ts`).
- **Usuários de demonstração (somente no modo mock):**
  - **ADMIN:** `admin@virtualbet.local` / `AdminPassword123!`
  - **USER:** `user@virtualbet.local` / `UserPassword123!` (saldo inicial: `1000.00` pontos virtuais)
