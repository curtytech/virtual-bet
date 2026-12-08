import { Request, Response } from 'express';
import { walletService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/httpResponse';

export const walletController = {
  findMe: asyncHandler(async (req: Request, res: Response) => {
    const data = await walletService.findByUserId(req.user!.id);
    return sendSuccess(res, data, 'Carteira consultada com sucesso.');
  }),

  findTransactions: asyncHandler(async (req: Request, res: Response) => {
    const data = await walletService.findTransactions(req.user!.id);
    return sendSuccess(res, data, 'Transações listadas com sucesso.');
  }),

  findTransactionById: asyncHandler(async (req: Request, res: Response) => {
    const data = await walletService.findTransactionById(
      req.user!.id,
      Number(req.params.id)
    );
    return sendSuccess(res, data, 'Transação encontrada com sucesso.');
  }),
};
