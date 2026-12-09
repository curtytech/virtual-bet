import { isSupabaseEnabled } from '../database/supabase';
import {
  mockAdminService,
  mockAuthService,
  mockBetService,
  mockCategoryService,
  mockEventService,
  mockOddService,
  mockParticipantService,
  mockResultService,
  mockUserService,
  mockWalletService,
} from './mocks/mockServices';
import {
  supabaseAdminService,
  supabaseAuthService,
  supabaseBetService,
  supabaseCategoryService,
  supabaseEventService,
  supabaseOddService,
  supabaseParticipantService,
  supabaseResultService,
  supabaseUserService,
  supabaseWalletService,
} from './supabase/supabaseServices';

const useSupabase = isSupabaseEnabled();

/**
 * Ponto único de exportação dos Services.
 * - Usa os services reais conectados ao Supabase quando SUPABASE_URL e
 *   SUPABASE_SERVICE_ROLE_KEY estão configurados no .env (fora de NODE_ENV=test).
 * - Mantém fallback para mocks em memória na suíte de testes automatizados ou sem .env.
 */
export const authService = useSupabase ? supabaseAuthService : mockAuthService;
export const userService = useSupabase ? supabaseUserService : mockUserService;
export const categoryService = useSupabase
  ? supabaseCategoryService
  : mockCategoryService;
export const participantService = useSupabase
  ? supabaseParticipantService
  : mockParticipantService;
export const eventService = useSupabase
  ? supabaseEventService
  : mockEventService;
export const oddService = useSupabase ? supabaseOddService : mockOddService;
export const walletService = useSupabase
  ? supabaseWalletService
  : mockWalletService;
export const betService = useSupabase ? supabaseBetService : mockBetService;
export const resultService = useSupabase
  ? supabaseResultService
  : mockResultService;
export const adminService = useSupabase
  ? supabaseAdminService
  : mockAdminService;
