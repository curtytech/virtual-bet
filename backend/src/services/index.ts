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

/**
 * Ponto único de exportação dos Services.
 * Para integrar os Services reais (BE08 + MySQL), basta substituir
 * as instâncias mockadas abaixo pelas implementações reais.
 */
export const authService = mockAuthService;
export const userService = mockUserService;
export const categoryService = mockCategoryService;
export const participantService = mockParticipantService;
export const eventService = mockEventService;
export const oddService = mockOddService;
export const walletService = mockWalletService;
export const betService = mockBetService;
export const resultService = mockResultService;
export const adminService = mockAdminService;
