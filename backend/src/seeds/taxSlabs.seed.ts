import prisma from '../../config/database';
import logger from '../../utils/logger';

/**
 * Seed Tax Slabs for FY 2025-26 (both Old and New regime)
 * Source: Income Tax Department of India
 */
export async function seedTaxSlabs() {
    logger.info('Seeding tax slabs for FY 2025-26...');

    const slabs = [
        // ─── New Regime FY 2025-26 ──────────────────────
        { fyYear: '2025-26', regime: 'NEW', minIncome: 0, maxIncome: 400000, rate: 0, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 400001, maxIncome: 800000, rate: 5, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 800001, maxIncome: 1200000, rate: 10, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 1200001, maxIncome: 1600000, rate: 15, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 1600001, maxIncome: 2000000, rate: 20, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 2000001, maxIncome: 2400000, rate: 25, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 2400001, maxIncome: null, rate: 30, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },

        // ─── Old Regime FY 2025-26 ──────────────────────
        { fyYear: '2025-26', regime: 'OLD', minIncome: 0, maxIncome: 250000, rate: 0, cessRate: 4, standardDeduction: 50000, rebateLimit: 500000 },
        { fyYear: '2025-26', regime: 'OLD', minIncome: 250001, maxIncome: 500000, rate: 5, cessRate: 4, standardDeduction: 50000, rebateLimit: 500000 },
        { fyYear: '2025-26', regime: 'OLD', minIncome: 500001, maxIncome: 1000000, rate: 20, cessRate: 4, standardDeduction: 50000, rebateLimit: 500000 },
        { fyYear: '2025-26', regime: 'OLD', minIncome: 1000001, maxIncome: null, rate: 30, cessRate: 4, standardDeduction: 50000, rebateLimit: 500000 },
    ];

    for (const slab of slabs) {
        await prisma.taxSlab.upsert({
            where: {
                fyYear_regime_minIncome: {
                    fyYear: slab.fyYear,
                    regime: slab.regime,
                    minIncome: slab.minIncome,
                },
            },
            update: slab,
            create: slab,
        });
    }

    logger.info(`Seeded ${slabs.length} tax slabs`);
}
