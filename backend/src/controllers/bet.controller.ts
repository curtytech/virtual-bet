import { Request, Response } from 'express';
import { betService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/httpResponse';

export const betController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const data = await betService.create(req.user!.id, req.body);
    return sendSuccess(res, data, 'Aposta registrada com sucesso.', 201);
  }),

  findAll: asyncHandler(async (req: Request, res: Response) => {
    const data = await betService.findAllByUser(req.user!.id);
    return sendSuccess(res, data, 'Apostas listadas com sucesso.');
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const data = await betService.findByIdForUser(
      req.user!.id,
      Number(req.params.id)
    );
    return sendSuccess(res, data, 'Aposta encontrada com sucesso.');
  }),
};
