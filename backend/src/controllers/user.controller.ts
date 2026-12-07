import { Request, Response } from 'express';
import { userService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendNoContent, sendSuccess } from '../utils/httpResponse';

export const userController = {
  findMe: asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.findMe(req.user!.id);
    return sendSuccess(res, user, 'Perfil consultado com sucesso.');
  }),

  updateMe: asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.updateMe(req.user!.id, req.body);
    return sendSuccess(res, user, 'Perfil atualizado com sucesso.');
  }),

  updatePassword: asyncHandler(async (req: Request, res: Response) => {
    await userService.updatePassword(req.user!.id, req.body);
    return sendNoContent(res);
  }),

  findAll: asyncHandler(async (_req: Request, res: Response) => {
    const users = await userService.findAll();
    return sendSuccess(res, users, 'Usuários listados com sucesso.');
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.findById(Number(req.params.id));
    return sendSuccess(res, user, 'Usuário encontrado com sucesso.');
  }),

  changeStatus: asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.changeStatus(Number(req.params.id), req.body);
    return sendSuccess(res, user, 'Status do usuário atualizado com sucesso.');
  }),
};
