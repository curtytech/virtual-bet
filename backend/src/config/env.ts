import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL ?? '',
  dbSslRejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
  supabaseUrl: process.env.SUPABASE_URL ?? '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  jwtSecret: process.env.JWT_SECRET ?? 'dev_secret_local_only',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  jwtIssuer: process.env.JWT_ISSUER ?? 'virtual-bet-api',
  jwtAudience: process.env.JWT_AUDIENCE ?? 'virtual-bet-client',
};
