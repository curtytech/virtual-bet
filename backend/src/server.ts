import { app } from './app';
import { env } from './config/env';
import { isSupabaseEnabled } from './database/supabase';

app.listen(env.port, () => {
  const dataSource = isSupabaseEnabled()
    ? 'Supabase (HTTPS)'
    : 'Mocks em memória (configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env)';

  console.log(`Servidor Backend rodando em http://localhost:${env.port}`);
  console.log(`Swagger UI disponível em http://localhost:${env.port}/docs`);
  console.log(`Fonte de dados ativa: ${dataSource}`);
});
