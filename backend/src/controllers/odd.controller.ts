import { Request, Response } from 'express';
import { oddService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendNoContent, sendSuccess } from '../utils/httpResponse';

export const oddController = {
  findByEventId: asyncHandler(async (req: Request, res: Response) => {
    const data = await oddService.findByEventId(Number(req.params.id));
    return sendSuccess(res, data, 'Cotações listadas com sucesso.');
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const data = await oddService.findById(Number(req.params.id));
    return sendSuccess(res, data, 'Cotação encontrada com sucesso.');
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = await oddService.create(Number(req.params.id), req.body);
    return sendSuccess(res, data, 'Cotação criada com sucesso.', 201);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = await oddService.update(Number(req.params.id), req.body);
    return sendSuccess(res, data, 'Cotação atualizada com sucesso.');
  }),

  changeStatus: asyncHandler(async (req: Request, res: Response) => {
    const data = await oddService.changeStatus(Number(req.params.id), req.body);
    return sendSuccess(res, data, 'Status da cotação atualizado com sucesso.');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await oddService.remove(Number(req.params.id));
    return sendNoContent(res);
  }),
};
