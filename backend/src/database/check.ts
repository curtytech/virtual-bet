import { env } from '../config/env';
import { checkDatabaseConnection, getPool } from './pool';
import { getSupabaseClient } from './supabase';

async function checkSupabaseHttps() {
  getSupabaseClient();

  const headers: Record<string, string> = {
    apikey: env.supabaseServiceRoleKey,
    Accept: 'application/openapi+json',
  };

  if (!env.supabaseServiceRoleKey.startsWith('sb_')) {
    headers.Authorization = `Bearer ${env.supabaseServiceRoleKey}`;
  }

  const response = await fetch(`${env.supabaseUrl.replace(/\/$/, '')}/rest/v1/`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Supabase API respondeu HTTP ${response.status}: ${body || response.statusText}`
    );
  }

  const openApi = (await response.json()) as {
    definitions?: Record<string, unknown>;
  };

  const tables = Object.keys(openApi.definitions ?? {})
    .filter((name) => !name.startsWith('rpc/'))
    .sort();

  console.log('Conexão com Supabase via HTTPS (porta 443) estabelecida com sucesso!');
  console.log('Tabelas expostas no schema public:', tables);
}

async function checkDirectPostgres() {
  const ok = await checkDatabaseConnection();
  if (!ok) {
    console.error('DATABASE_URL não configurada no .env.');
    process.exitCode = 1;
    return;
  }

  const res = await getPool().query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
     ORDER BY table_name`
  );

  console.log('Conexão direta com PostgreSQL (Supabase) estabelecida com sucesso!');
  console.log(
    'Tabelas encontradas:',
    res.rows.map((r: { table_name: string }) => r.table_name)
  );
}

async function main() {
  try {
    if (env.supabaseUrl && env.supabaseServiceRoleKey) {
      await checkSupabaseHttps();
      return;
    }

    await checkDirectPostgres();
  } catch (error) {
    console.error('Falha ao conectar no Supabase:', error);
    process.exitCode = 1;
  } finally {
    if (!env.supabaseUrl && process.env.DATABASE_URL) {
      await getPool().end().catch(() => undefined);
    }
  }
}

void main();
