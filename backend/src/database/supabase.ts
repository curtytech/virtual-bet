import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env';

let supabaseClient: SupabaseClient | null = null;

export function isSupabaseEnabled(): boolean {
  return (
    env.nodeEnv !== 'test' &&
    Boolean(env.supabaseUrl && env.supabaseServiceRoleKey)
  );
}

export function getSupabaseClient(): SupabaseClient {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error(
      'SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não configuradas no arquivo .env.'
    );
  }

  if (!supabaseClient) {
    supabaseClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return supabaseClient;
}

export async function checkSupabaseConnection(): Promise<boolean> {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return false;
  }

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
    throw new Error(`Supabase API respondeu HTTP ${response.status}`);
  }

  return true;
}
