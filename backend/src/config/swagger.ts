import { env } from './env';

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Plataforma BET Simulada — Backend API',
    version: '1.0.0',
    description:
      'API REST da plataforma BET simulada (ambiente exclusivamente fictício, com pontos virtuais e sem valor financeiro).',
  },
  servers: [
    {
      url: `http://localhost:${env.port}/api/v1`,
      description: 'Servidor local de desenvolvimento',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      SuccessResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operação realizada com sucesso.' },
          data: { type: 'object' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: { type: 'string', example: 'VALIDATION_ERROR' },
          message: { type: 'string', example: 'Dados de entrada inválidos.' },
          requestId: { type: 'string', example: 'uuid-da-requisicao' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Verifica disponibilidade da API',
        responses: { 200: { description: 'API operacional' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Cadastro de novo usuário (role USER + carteira inicial)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nome', 'email', 'senha'],
                properties: {
                  nome: { type: 'string', example: 'Maria Silva' },
                  email: { type: 'string', example: 'maria@exemplo.com' },
                  senha: { type: 'string', example: 'SenhaForte12345!' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Usuário criado' },
          409: { description: 'E-mail já cadastrado' },
          422: { description: 'Erro de validação' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Autenticação de usuário',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'senha'],
                properties: {
                  email: { type: 'string', example: 'user@virtualbet.local' },
                  senha: { type: 'string', example: 'UserPassword123!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login realizado' },
          401: { description: 'Credenciais inválidas' },
          403: { description: 'Conta bloqueada' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Encerra a sessão atual',
        security: [{ bearerAuth: [] }],
        responses: { 204: { description: 'Sessão encerrada' } },
      },
    },
    '/users/me': {
      get: {
        tags: ['Users'],
        summary: 'Consulta perfil do usuário autenticado',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Dados do usuário' } },
      },
      patch: {
        tags: ['Users'],
        summary: 'Atualiza nome ou e-mail do usuário autenticado',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  nome: { type: 'string', example: 'Usuário Atualizado' },
                  email: { type: 'string', example: 'novo@virtualbet.local' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Perfil atualizado' }, 409: { description: 'E-mail já cadastrado' } },
      },
    },
    '/users/me/password': {
      patch: {
        tags: ['Users'],
        summary: 'Atualiza senha do usuário autenticado',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['senhaAtual', 'novaSenha'],
                properties: {
                  senhaAtual: { type: 'string', example: 'UserPassword123!' },
                  novaSenha: { type: 'string', example: 'NovaSenhaForte123!' },
                },
              },
            },
          },
        },
        responses: { 204: { description: 'Senha atualizada' }, 401: { description: 'Senha atual incorreta' } },
      },
    },
    '/users': {
      get: {
        tags: ['Users (ADMIN)'],
        summary: 'Lista todos os usuários',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Lista de usuários' } },
      },
    },
    '/users/{id}': {
      get: {
        tags: ['Users (ADMIN)'],
        summary: 'Consulta usuário por ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Usuário encontrado' } },
      },
    },
    '/users/{id}/status': {
      patch: {
        tags: ['Users (ADMIN)'],
        summary: 'Bloqueia/ativa/inativa usuário',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['ACTIVE', 'BLOCKED', 'INACTIVE'], example: 'BLOCKED' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Status atualizado' } },
      },
    },
    '/categories': {
      get: { tags: ['Categories'], summary: 'Lista categorias', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['Categories'],
        summary: 'Cria categoria (ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nome'],
                properties: {
                  nome: { type: 'string', example: 'Basquete' },
                  descricao: { type: 'string', example: 'Ligas simuladas de basquete' },
                  ativo: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Criada' } },
      },
    },
    '/categories/{id}': {
      get: {
        tags: ['Categories'],
        summary: 'Consulta categoria por ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      patch: {
        tags: ['Categories'],
        summary: 'Atualiza categoria (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Atualizada' } },
      },
      delete: {
        tags: ['Categories'],
        summary: 'Inativa categoria (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 204: { description: 'Inativada' } },
      },
    },
    '/participants': {
      get: { tags: ['Participants'], summary: 'Lista participantes', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['Participants'],
        summary: 'Cria participante (ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['categoriaId', 'nome'],
                properties: {
                  categoriaId: { type: 'integer', example: 1 },
                  nome: { type: 'string', example: 'Time Gamma' },
                  ativo: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Criado' } },
      },
    },
    '/participants/{id}': {
      get: {
        tags: ['Participants'],
        summary: 'Consulta participante por ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      patch: {
        tags: ['Participants'],
        summary: 'Atualiza participante (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Atualizado' } },
      },
      delete: {
        tags: ['Participants'],
        summary: 'Inativa participante (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 204: { description: 'Inativado' } },
      },
    },
    '/events': {
      get: { tags: ['Events'], summary: 'Lista eventos', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['Events'],
        summary: 'Cria evento (ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['categoriaId', 'titulo', 'dataInicio', 'participanteIds'],
                properties: {
                  categoriaId: { type: 'integer', example: 1 },
                  titulo: { type: 'string', example: 'Time Alpha vs Time Gamma' },
                  descricao: { type: 'string', example: 'Jogo amistoso simulado' },
                  dataInicio: { type: 'string', format: 'date-time', example: '2026-12-20T18:00:00.000Z' },
                  participanteIds: { type: 'array', items: { type: 'integer' }, example: [1, 2] },
                  status: { type: 'string', enum: ['SCHEDULED', 'OPEN', 'CLOSED', 'FINISHED', 'CANCELED'], example: 'OPEN' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Criado' } },
      },
    },
    '/events/{id}': {
      get: {
        tags: ['Events'],
        summary: 'Consulta evento por ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      patch: {
        tags: ['Events'],
        summary: 'Atualiza evento (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Atualizado' } },
      },
      delete: {
        tags: ['Events'],
        summary: 'Remove/cancela evento (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 204: { description: 'Removido' } },
      },
    },
    '/events/{id}/status': {
      patch: {
        tags: ['Events'],
        summary: 'Altera status do evento (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['SCHEDULED', 'OPEN', 'CLOSED', 'FINISHED', 'CANCELED'], example: 'CLOSED' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Atualizado' } },
      },
    },
    '/events/{id}/cancel': {
      post: {
        tags: ['Events'],
        summary: 'Cancela evento e reembolsa apostas pendentes (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Cancelado' } },
      },
    },
    '/events/{id}/odds': {
      get: {
        tags: ['Odds'],
        summary: 'Lista cotações de um evento',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      post: {
        tags: ['Odds'],
        summary: 'Cria cotação para um evento (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['descricao', 'odd'],
                properties: {
                  descricao: { type: 'string', example: 'Vitória Time Beta' },
                  odd: { type: 'string', example: '2.75' },
                  status: { type: 'string', enum: ['ACTIVE', 'SUSPENDED', 'CLOSED'], example: 'ACTIVE' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Criada' } },
      },
    },
    '/odds/{id}': {
      get: {
        tags: ['Odds'],
        summary: 'Consulta cotação por ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      patch: {
        tags: ['Odds'],
        summary: 'Atualiza cotação (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Atualizada' } },
      },
      delete: {
        tags: ['Odds'],
        summary: 'Encerra cotação (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 204: { description: 'Encerrada' } },
      },
    },
    '/odds/{id}/status': {
      patch: {
        tags: ['Odds'],
        summary: 'Altera status da cotação (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Atualizada' } },
      },
    },
    '/wallet': {
      get: {
        tags: ['Wallet'],
        summary: 'Consulta carteira virtual do usuário (USER)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/wallet/transactions': {
      get: {
        tags: ['Wallet'],
        summary: 'Lista transações da carteira (USER)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/wallet/transactions/{id}': {
      get: {
        tags: ['Wallet'],
        summary: 'Consulta transação específica do titular (USER)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' }, 403: { description: 'Acesso negado' } },
      },
    },
    '/bets': {
      post: {
        tags: ['Bets'],
        summary: 'Registra aposta simulada com chave de idempotência (USER)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['cotacao_id', 'valor', 'versao', 'chave_idempotencia'],
                properties: {
                  cotacao_id: { type: 'integer', example: 1 },
                  valor: { type: 'string', example: '50.00' },
                  versao: { type: 'integer', example: 1 },
                  chave_idempotencia: { type: 'string', example: 'bet-req-0001' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Aposta registrada' },
          409: { description: 'Transação duplicada ou cotação alterada' },
          422: { description: 'Saldo insuficiente ou evento fechado' },
        },
      },
      get: {
        tags: ['Bets'],
        summary: 'Lista histórico de apostas do usuário (USER)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/bets/{id}': {
      get: {
        tags: ['Bets'],
        summary: 'Consulta aposta específica do titular (USER)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/events/{id}/result': {
      get: {
        tags: ['Results'],
        summary: 'Consulta resultado de um evento',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
      post: {
        tags: ['Results'],
        summary: 'Registra resultado e processa premiações (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  cotacaoVencedoraId: { type: 'integer', example: 1 },
                  golsMandante: { type: 'integer', minimum: 0, nullable: true, example: 2 },
                  golsVisitante: { type: 'integer', minimum: 0, nullable: true, example: 1 },
                  descricao: { type: 'string', example: 'Time Alpha venceu por 2x1' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Resultado registrado' }, 409: { description: 'Resultado já registrado' } },
      },
    },
    '/admin/dashboard': {
      get: {
        tags: ['Admin'],
        summary: 'Resumo administrativo (ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/admin/bets': {
      get: {
        tags: ['Admin'],
        summary: 'Lista todas as apostas (ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/admin/bets/{id}': {
      get: {
        tags: ['Admin'],
        summary: 'Consulta aposta por ID (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/admin/transactions': {
      get: {
        tags: ['Admin'],
        summary: 'Lista todas as transações (ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/admin/logs': {
      get: {
        tags: ['Admin'],
        summary: 'Lista logs administrativos (ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
  },
};
