import { checkDatabaseConnection, getPool } from './pool';

async function main() {
  try {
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

    console.log('Conexão com PostgreSQL (Supabase) estabelecida com sucesso!');
    console.log(
      'Tabelas encontradas:',
      res.rows.map((r: { table_name: string }) => r.table_name)
    );
  } catch (error) {
    console.error('Falha ao conectar no Supabase:', error);
    process.exitCode = 1;
  } finally {
    if (process.env.DATABASE_URL) {
      await getPool().end().catch(() => undefined);
    }
  }
}

void main();
