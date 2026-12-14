# Virtual Bet — Plataforma BET Simulada v1.0

Projeto acadêmico/simulado de plataforma de apostas com saldo virtual, composto por:
- **`backend/`**: API REST em Node.js + TypeScript + Express conectada ao **Supabase** (via HTTPS) com autenticação JWT e sessões no banco.
- **`Frontend/`**: Interface web do projeto.

---

## Pré-requisitos

- **Node.js 20+** (recomendado v22)
- **npm** (vem junto com o Node.js)
- Acesso ao projeto no **Supabase** (ou as chaves compartilhadas pela equipe)

---

## Tutorial: como rodar na sua máquina (após clonar)

### 1. Clonar e instalar dependências
```bash
git clone <URL_DO_REPOSITORIO>
cd virtual-bet/backend
npm install
```
> **Windows PowerShell:** se aparecer erro dizendo que `npm.ps1` não pode ser carregado pela política de execução de scripts, use **`npm.cmd`** no lugar de `npm` em todos os comandos:
> - `npm.cmd install`
> - `npm.cmd run db:check`
> - `npm.cmd run dev`
> - `npm.cmd test`

### 2. Criar o arquivo `.env`
O arquivo `.env` **não vai para o GitHub** por segurança (está no `.gitignore`). Crie o seu a partir do modelo:

**No PowerShell:**
```powershell
Copy-Item .env.example .env
```
**No Git Bash / Linux / macOS:**
```bash
cp .env.example .env
```

### 3. Preencher as chaves do Supabase no `backend/.env`
Abra `backend/.env` e preencha principalmente estas duas variáveis (usadas na conexão HTTPS pela porta `443`, que funciona mesmo em redes com firewall que bloqueia a porta `5432`):

```env
SUPABASE_URL=https://dgvwocynamikulultuqq.supabase.co
SUPABASE_SERVICE_ROLE_KEY=COLE_A_SECRET_KEY_AQUI
```

#### Onde pegar a `SUPABASE_SERVICE_ROLE_KEY`?
- **Opção 1 (recomendada):** peça para ser convidado no projeto do Supabase (*Organization Settings → Team → Invite*). Depois acesse no painel:
  **Project Settings → API Keys → Secret keys (`sb_secret_...`)** (ou na aba *Legacy API keys*, a chave `service_role`).
- **Opção 2:** peça a chave no privado para quem administra o projeto (nunca publique em issues, commits ou grupos públicos).

#### Sobre as outras variáveis do `.env`
- **`JWT_SECRET`**: usado para assinar os tokens de login. Para desenvolvimento local, qualquer texto forte funciona (ex.: `minha_chave_local_123`). Em produção, use uma chave longa e aleatória.
- **`DATABASE_URL`** *(opcional)*: só é necessária se você quiser conectar direto ao PostgreSQL na porta `5432` (em redes corporativas/escolares essa porta costuma ser bloqueada; por isso o backend prioriza `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` via HTTPS). Caso preencha a senha na `DATABASE_URL` e ela contenha `@`, troque `@` por `%40`.

> **Importante — Segurança:**
> - **Nunca** faça commit do arquivo `.env`.
> - **Nunca** use a `SUPABASE_SERVICE_ROLE_KEY` (`sb_secret_...`) no **Frontend** — ela tem acesso total ao banco e deve ficar apenas no `backend/.env`. No Frontend, se necessário, use somente a chave pública (`sb_publishable_...`).

### 4. Testar a conexão com o Supabase
Dentro de `backend/`:
```powershell
# PowerShell (Windows)
npm.cmd run db:check

# Git Bash / Linux / macOS
npm run db:check
```
Se estiver tudo certo, o terminal exibirá:
- `Conexão com Supabase via HTTPS (porta 443) estabelecida com sucesso!`
- A lista das 12 tabelas do banco (`apostas`, `carteiras`, `categorias`, `cotacoes`, `eventos`, `eventos_participantes`, `logs`, `participantes`, `resultados`, `sessoes`, `transacoes`, `usuarios`).

### 5. Subir o Backend e o Frontend (2 terminais)

Para o projeto funcionar completo, mantenha **dois terminais abertos ao mesmo tempo**:

#### Terminal 1 — Backend (`backend/`)
```powershell
cd backend

# PowerShell (Windows)
npm.cmd run dev

# Git Bash / Linux / macOS
npm run dev
```
Você verá no terminal:
- **API Base:** `http://localhost:3000/api/v1`
- **Health Check (status da API + banco):** `http://localhost:3000/api/v1/health`
- **Swagger UI (testar rotas pelo navegador):** `http://localhost:3000/docs`
- `Fonte de dados ativa: Supabase (HTTPS)` *(ou `Mocks em memória` caso o `.env` esteja sem chaves)*

> **Importante:** sempre que alterar o arquivo `backend/.env`, pare o backend (`Ctrl + C`) e rode `npm.cmd run dev` novamente.

#### Terminal 2 — Frontend (raiz do repositório `virtual-bet/`)

**Opção A (recomendada — Python, sem alterar o `.env`):**
```powershell
python -m http.server 5173 --directory Frontend
```
Acesse **`http://localhost:5173/login2.html`** (use exatamente `localhost`, e não `127.0.0.1`, `[::]` ou `file://`, para bater com o CORS configurado em `FRONTEND_URL=http://localhost:5173`).

**Opção B (Live Server do VS Code):**
Se preferir abrir `Frontend/login2.html` com o **Live Server** (geralmente `http://127.0.0.1:5500` ou `http://localhost:5500`), ajuste a variável `FRONTEND_URL` no `backend/.env` para a URL exata exibida no navegador (sem `/` no final) e reinicie o backend:
```env
FRONTEND_URL=http://127.0.0.1:5500
```

### 6. Acessando como USER e como ADMIN
- **USER (`index.html` e `carteira.html`):** cadastre-se em `cadastro2.html` (contas novas iniciam como `USER` e recebem saldo virtual inicial) para visualizar eventos `OPEN`, montar bilhetes e apostar.
- **ADMIN (`admin.html`):** gerencia categorias, participantes, eventos, cotações (odds), resultados e usuários.
  - **No Supabase:** altere a coluna `role` do usuário desejado para `ADMIN` (em maiúsculo) na tabela `usuarios`.
  - **Para apurar um resultado:** mude o status do evento de `OPEN` para `CLOSED` antes de registrar o resultado e processar as premiações.

---

## Rodando sem chaves do Supabase (Modo Mock / Testes)

Se algum colega quiser testar o Frontend ou rodar os testes automatizados **sem configurar o Supabase**, basta deixar `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` em branco no `.env` (ou não criar o `.env`): o backend sobe automaticamente com dados mockados em memória.

Para rodar a suíte de testes automatizados (sempre isolada com mocks, não altera o banco real):
```powershell
cd backend
npm.cmd test   # ou: npm test
```

Para detalhes técnicos da API, veja [backend/README.md](backend/README.md) e [backend/docs/INTEGRACAO_BACKEND.md](backend/docs/INTEGRACAO_BACKEND.md).
