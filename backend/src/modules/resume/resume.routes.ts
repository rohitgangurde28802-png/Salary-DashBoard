import { Router } from 'express';
import multer from 'multer';
import * as resumeController from './resume.controller';
import { authenticate } from '../../middleware/auth';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    fileFilter: (_req, file, cb) => {
        const allowedTypes = ['application/pdf', 'text/plain'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF and TXT files are allowed'));
        }
    },
});

const router = Router();

router.post('/upload', authenticate, upload.single('file'), resumeController.uploadResume);
router.get('/', authenticate, resumeController.listResumes);
router.get('/:id', authenticate, resumeController.getResume);

export default router;
