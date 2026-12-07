import { Request, Response } from 'express';
import { authService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendNoContent, sendSuccess } from '../utils/httpResponse';

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    return sendSuccess(res, result, 'Usuário cadastrado com sucesso.', 201);
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    return sendSuccess(res, result, 'Login realizado com sucesso.');
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    await authService.logout(req.user!.sessionId);
    return sendNoContent(res);
  }),
};
