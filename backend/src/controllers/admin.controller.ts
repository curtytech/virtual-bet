import { Request, Response } from 'express';
import { adminService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/httpResponse';

export const adminController = {
  dashboard: asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminService.getDashboard();
    return sendSuccess(res, data, 'Dashboard administrativo carregado.');
  }),

  findAllBets: asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminService.findAllBets();
    return sendSuccess(res, data, 'Apostas listadas com sucesso.');
  }),

  findBetById: asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.findBetById(Number(req.params.id));
    return sendSuccess(res, data, 'Aposta encontrada com sucesso.');
  }),

  findAllTransactions: asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminService.findAllTransactions();
    return sendSuccess(res, data, 'Transações listadas com sucesso.');
  }),

  findLogs: asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminService.findLogs();
    return sendSuccess(res, data, 'Logs administrativos listados.');
  }),
};
