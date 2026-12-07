# Guia de Integração — Camada de APIs para o Time Backend / Frontend / Testes

A camada de APIs (`BE06`, `BE07`, `BE10`, `BE12`, `BE14`) já está implementada e rodando de forma independente com mocks em memória.

## 1. Para o time de Frontend e Testes
- Suba o servidor localmente em `backend/`: `npm install && npm run dev`
- **Swagger UI:** `http://localhost:3000/docs`
- **OpenAPI JSON:** `http://localhost:3000/docs.json`
- **Collection Postman:** importe `backend/docs/postman_collection.json` no Postman.
- **Padrão de Resposta:**
  - Sucesso: `{ "success": true, "message": "...", "data": ... }`
  - Erro: `{ "success": false, "error": "CODIGO_INTERNO", "message": "...", "requestId": "..." }`

## 2. Para o time de Backend (`BE02`, `BE03`, `BE08`, `BE09`)
Nenhuma rota, controller ou validador Zod precisa ser reescrito quando o banco MySQL e o JWT real ficarem prontos:

1. **Services Reais (`BE08`):**
   - Implementem as classes seguindo exatamente as interfaces de `src/services/interfaces.ts` (usando os DTOs de `src/dtos/index.ts` e os `AppError` de `src/errors/AppError.ts`).
   - Depois, basta trocar as exportações em `src/services/index.ts` apontando para os Services reais conectados aos Repositories MySQL (`BE09`).
2. **Auth Real (`BE03`):**
   - Substituam a lógica mockada de `src/middlewares/auth.middleware.ts` pela verificação do JWT real (`JWT_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`) + consulta da sessão na tabela `sessoes` e status do usuário, preenchendo `req.user = { id, role, status, sessionId }`.
