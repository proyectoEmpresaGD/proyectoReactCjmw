import { Router } from 'express';
import multer from 'multer';
import { QuotesController } from '../controllers/quotesController.js';
import { requestLimit } from '../middlewares/requestLimits.js';

const upload = multer({
    limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 5, fieldSize: 512, parts: 7 },
});

export const createQuotesRouter = ({ adminAccess }) => {
    const router = Router();
    const controller = new QuotesController();

    router.post(
        ['/register-and-sign', '/register-sign'],
        ...adminAccess,
        requestLimit(12),
        upload.single('file'),
        controller.registerAndSign.bind(controller)
    );
    router.get('/:ref', requestLimit(60, 60_000), controller.getByRef.bind(controller));
    return router;
};
