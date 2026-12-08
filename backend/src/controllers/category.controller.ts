import { Request, Response } from 'express';
import { categoryService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendNoContent, sendSuccess } from '../utils/httpResponse';

export const categoryController = {
  findAll: asyncHandler(async (_req: Request, res: Response) => {
    const data = await categoryService.findAll();
    return sendSuccess(res, data, 'Categorias listadas com sucesso.');
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const data = await categoryService.findById(Number(req.params.id));
    return sendSuccess(res, data, 'Categoria encontrada com sucesso.');
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = await categoryService.create(req.body);
    return sendSuccess(res, data, 'Categoria criada com sucesso.', 201);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = await categoryService.update(Number(req.params.id), req.body);
    return sendSuccess(res, data, 'Categoria atualizada com sucesso.');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await categoryService.remove(Number(req.params.id));
    return sendNoContent(res);
  }),
};
