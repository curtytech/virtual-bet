import { z } from 'zod';
import { EventStatus, OddStatus, UserStatus } from '../enums';

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('ID deve ser um inteiro positivo.'),
});

export const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100, 'Limite máximo de 100 itens.').default(20),
  })
  .strict();

// Auth & Users
export const registerSchema = z
  .object({
    nome: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(100),
    email: z.string().trim().email('E-mail inválido.').max(255),
    senha: z
      .string()
      .min(12, 'A senha deve possuir no mínimo 12 caracteres.')
      .max(128, 'A senha deve possuir no máximo 128 caracteres.'),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email('E-mail inválido.').max(255),
    senha: z.string().min(1, 'Senha é obrigatória.').max(128),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    nome: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().email().max(255).optional(),
  })
  .strict()
  .refine((data) => data.nome !== undefined || data.email !== undefined, {
    message: 'Informe ao menos um campo para atualização.',
  });

export const updatePasswordSchema = z
  .object({
    senhaAtual: z.string().min(1, 'Senha atual é obrigatória.').max(128),
    novaSenha: z
      .string()
      .min(12, 'A nova senha deve possuir no mínimo 12 caracteres.')
      .max(128),
  })
  .strict();

export const updateUserStatusSchema = z
  .object({
    status: z.nativeEnum(UserStatus),
  })
  .strict();

// Categories
export const createCategorySchema = z
  .object({
    nome: z.string().trim().min(2).max(100),
    descricao: z.string().trim().max(255).optional(),
    ativo: z.boolean().optional(),
  })
  .strict();

export const updateCategorySchema = createCategorySchema.partial();

// Participants
export const createParticipantSchema = z
  .object({
    categoriaId: z.number().int().positive(),
    nome: z.string().trim().min(2).max(100),
    ativo: z.boolean().optional(),
  })
  .strict();

export const updateParticipantSchema = createParticipantSchema.partial();

// Events
export const createEventSchema = z
  .object({
    categoriaId: z.number().int().positive(),
    titulo: z.string().trim().min(3).max(150),
    descricao: z.string().trim().max(2000).optional(),
    dataInicio: z.string().datetime({ message: 'dataInicio deve ser ISO 8601 válida.' }),
    participanteIds: z.array(z.number().int().positive()).min(1),
    status: z.nativeEnum(EventStatus).optional(),
  })
  .strict();

export const updateEventSchema = createEventSchema.omit({ status: true }).partial();

export const updateEventStatusSchema = z
  .object({
    status: z.nativeEnum(EventStatus),
  })
  .strict();

// Odds
export const createOddSchema = z
  .object({
    descricao: z.string().trim().min(2).max(150),
    odd: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,4})?$/, 'Cotação deve ser decimal com até 4 casas (ex: "2.10").')
      .refine((v) => Number(v) > 1, 'A cotação deve ser superior a 1.00.'),
    status: z.nativeEnum(OddStatus).optional(),
  })
  .strict();

export const updateOddSchema = createOddSchema.omit({ status: true }).partial();

export const updateOddStatusSchema = z
  .object({
    status: z.nativeEnum(OddStatus),
  })
  .strict();

// Bets
export const createBetSchema = z
  .object({
    cotacao_id: z.number().int().positive(),
    valor: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,2})?$/, 'Valor deve ser decimal com até 2 casas (ex: "50.00").')
      .refine((v) => Number(v) > 0, 'O valor da aposta deve ser superior a zero.'),
    versao: z.number().int().min(1),
    chave_idempotencia: z.string().trim().min(8).max(100),
  })
  .strict();

// Results
export const createResultSchema = z
  .object({
    cotacaoVencedoraId: z.number().int().positive().optional(),
    golsMandante: z
      .number()
      .int('Gols do mandante deve ser um número inteiro.')
      .min(0, 'Gols do mandante não pode ser negativo.')
      .nullable()
      .optional(),
    golsVisitante: z
      .number()
      .int('Gols do visitante deve ser um número inteiro.')
      .min(0, 'Gols do visitante não pode ser negativo.')
      .nullable()
      .optional(),
    descricao: z.string().trim().max(2000).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const hasHome = data.golsMandante !== undefined && data.golsMandante !== null;
    const hasAway = data.golsVisitante !== undefined && data.golsVisitante !== null;

    if (hasHome !== hasAway) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Placar incompleto: informe golsMandante e golsVisitante.',
        path: [hasHome ? 'golsVisitante' : 'golsMandante'],
      });
      return;
    }

    if (data.cotacaoVencedoraId === undefined && !hasHome) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Informe cotacaoVencedoraId ou o placar completo (golsMandante e golsVisitante).',
        path: ['cotacaoVencedoraId'],
      });
    }
  });
