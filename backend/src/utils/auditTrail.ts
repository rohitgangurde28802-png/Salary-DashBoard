import prisma from '../config/database';

interface AuditEntry {
    userId?: string;
    action: string;
    entityType?: string;
    entityId?: string;
    oldValue?: any;
    newValue?: any;
    ipAddress?: string;
}

export async function createAuditLog(entry: AuditEntry): Promise<void> {
    try {
        await prisma.auditLog.create({
            data: {
                userId: entry.userId,
                action: entry.action,
                entityType: entry.entityType,
                entityId: entry.entityId,
                oldValue: entry.oldValue ? JSON.stringify(entry.oldValue) : undefined,
                newValue: entry.newValue ? JSON.stringify(entry.newValue) : undefined,
                ipAddress: entry.ipAddress,
            },
        });
    } catch (error) {
        // Audit logging should never break the main flow
        console.error('Failed to create audit log:', error);
    }
}

export async function getAuditLogs(filters: {
    userId?: string;
    action?: string;
    entityType?: string;
    limit?: number;
    offset?: number;
}) {
    return prisma.auditLog.findMany({
        where: {
            ...(filters.userId && { userId: filters.userId }),
            ...(filters.action && { action: filters.action }),
            ...(filters.entityType && { entityType: filters.entityType }),
        },
        orderBy: { timestamp: 'desc' },
        take: filters.limit || 50,
        skip: filters.offset || 0,
        include: {
            user: { select: { id: true, name: true, email: true } },
        },
    });
}
