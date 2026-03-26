import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { getAuditLogs } from '../../utils/auditTrail';

/**
 * Reports module — Phase 1 stub
 * PDF/CSV export will be implemented in Phase 2
 */

export async function getAuditTrail(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
        const { action, entityType, limit, offset } = req.query;

        const logs = await getAuditLogs({
            userId: req.userRole === 'ADMIN' ? undefined : req.userId,
            action: action as string,
            entityType: entityType as string,
            limit: limit ? parseInt(limit as string) : 50,
            offset: offset ? parseInt(offset as string) : 0,
        });

        res.json({ auditLogs: logs, count: logs.length });
    } catch (error) {
        next(error);
    }
}

export async function exportReport(_req: AuthRequest, res: Response): Promise<void> {
    // Phase 2: implement PDF/CSV export
    res.status(501).json({
        error: 'Export functionality coming in Phase 2',
        availableFormats: ['PDF', 'CSV'],
        estimatedRelease: 'Week 8',
    });
}
