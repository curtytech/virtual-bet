import { Request, Response } from 'express';
import { participantService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendNoContent, sendSuccess } from '../utils/httpResponse';

export const participantController = {
  findAll: asyncHandler(async (_req: Request, res: Response) => {
    const data = await participantService.findAll();
    return sendSuccess(res, data, 'Participantes listados com sucesso.');
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const data = await participantService.findById(Number(req.params.id));
    return sendSuccess(res, data, 'Participante encontrado com sucesso.');
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = await participantService.create(req.body);
    return sendSuccess(res, data, 'Participante criado com sucesso.', 201);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = await participantService.update(Number(req.params.id), req.body);
    return sendSuccess(res, data, 'Participante atualizado com sucesso.');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await participantService.remove(Number(req.params.id));
    return sendNoContent(res);
  }),
};
