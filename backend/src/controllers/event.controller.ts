import { Request, Response } from 'express';
import { eventService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendNoContent, sendSuccess } from '../utils/httpResponse';

export const eventController = {
  findAll: asyncHandler(async (_req: Request, res: Response) => {
    const data = await eventService.findAll();
    return sendSuccess(res, data, 'Eventos listados com sucesso.');
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const data = await eventService.findById(Number(req.params.id));
    return sendSuccess(res, data, 'Evento encontrado com sucesso.');
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = await eventService.create(req.body);
    return sendSuccess(res, data, 'Evento criado com sucesso.', 201);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = await eventService.update(Number(req.params.id), req.body);
    return sendSuccess(res, data, 'Evento atualizado com sucesso.');
  }),

  changeStatus: asyncHandler(async (req: Request, res: Response) => {
    const data = await eventService.changeStatus(Number(req.params.id), req.body);
    return sendSuccess(res, data, 'Status do evento atualizado com sucesso.');
  }),

  cancel: asyncHandler(async (req: Request, res: Response) => {
    const data = await eventService.cancel(Number(req.params.id), req.user!.id);
    return sendSuccess(res, data, 'Evento cancelado com sucesso.');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await eventService.remove(Number(req.params.id));
    return sendNoContent(res);
  }),
};
