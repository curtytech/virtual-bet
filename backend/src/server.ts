import { app } from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  console.log(`Servidor Backend rodando em http://localhost:${env.port}`);
  console.log(`Swagger UI disponível em http://localhost:${env.port}/docs`);
});
