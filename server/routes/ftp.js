import { requestLimit } from '../middlewares/requestLimits.js';
import { Router } from 'express';
import { FtpController } from '../controllers/ftpController.js';

export const createFtpRouter = () => {
    const ftpRouter = Router();
    const controller = new FtpController();

    ftpRouter.get('/image', requestLimit(60, 60_000), controller.getImageFromFtp.bind(controller));

    return ftpRouter;
};
