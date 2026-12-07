import { Request, Response } from 'express';
import { resultService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/httpResponse';

export const resultController = {
  findByEventId: asyncHandler(async (req: Request, res: Response) => {
    const data = await resultService.findByEventId(Number(req.params.id));
    return sendSuccess(res, data, 'Resultado consultado com sucesso.');
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = await resultService.create(
      Number(req.params.id),
      req.user!.id,
      req.body
    );
    return sendSuccess(res, data, 'Resultado registrado com sucesso.', 201);
  }),
};
