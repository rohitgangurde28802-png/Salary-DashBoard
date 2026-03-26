import { Router } from 'express';
import * as reportsController from './reports.controller';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.get('/audit', authenticate, reportsController.getAuditTrail);
router.get('/export', authenticate, reportsController.exportReport);

export default router;
