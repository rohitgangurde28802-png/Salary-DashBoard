import prisma from '../../config/database';
import logger from '../../utils/logger';

/**
 * Seed Salary Benchmarks — sample data for MVP
 * Source: Aggregated from publicly available salary surveys (Glassdoor, AmbitionBox, PayScale)
 * Confidence: MEDIUM — aggregated estimates, not verified individual data points
 * Update cadence: Quarterly manual refresh
 */
export async function seedBenchmarks() {
    logger.info('Seeding salary benchmarks...');

    // We need location IDs — find seeded pincodes
    const mumbai = await prisma.pincode.findFirst({ where: { pincode: '400001' } });
    const delhi = await prisma.pincode.findFirst({ where: { pincode: '110001' } });
    const bangalore = await prisma.pincode.findFirst({ where: { pincode: '560001' } });
    const hyderabad = await prisma.pincode.findFirst({ where: { pincode: '500001' } });
    const pune = await prisma.pincode.findFirst({ where: { pincode: '411001' } });
    const chennai = await prisma.pincode.findFirst({ where: { pincode: '600001' } });

    if (!mumbai || !delhi || !bangalore || !hyderabad || !pune || !chennai) {
        logger.warn('Pincode seed data not found — run pincode seeds first');
        return;
    }

    const benchmarks = [
        // ─── Software Engineer ──────────────────────────
        { roleTitle: 'Software Engineer', experienceMin: 0, experienceMax: 2, locationId: bangalore.id, percentile25: 500000, percentile50: 700000, percentile75: 1000000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 0, experienceMax: 2, locationId: mumbai.id, percentile25: 450000, percentile50: 650000, percentile75: 950000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 0, experienceMax: 2, locationId: delhi.id, percentile25: 400000, percentile50: 600000, percentile75: 900000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 0, experienceMax: 2, locationId: hyderabad.id, percentile25: 420000, percentile50: 620000, percentile75: 920000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 2, experienceMax: 5, locationId: bangalore.id, percentile25: 900000, percentile50: 1400000, percentile75: 2000000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 2, experienceMax: 5, locationId: mumbai.id, percentile25: 850000, percentile50: 1300000, percentile75: 1900000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 5, experienceMax: 10, locationId: bangalore.id, percentile25: 1800000, percentile50: 2500000, percentile75: 3500000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Software Engineer', experienceMin: 5, experienceMax: 10, locationId: mumbai.id, percentile25: 1700000, percentile50: 2400000, percentile75: 3400000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },

        // ─── Senior Software Engineer ───────────────────
        { roleTitle: 'Senior Software Engineer', experienceMin: 5, experienceMax: 8, locationId: bangalore.id, percentile25: 2000000, percentile50: 3000000, percentile75: 4200000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Senior Software Engineer', experienceMin: 5, experienceMax: 8, locationId: mumbai.id, percentile25: 1900000, percentile50: 2800000, percentile75: 4000000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Senior Software Engineer', experienceMin: 8, experienceMax: 15, locationId: bangalore.id, percentile25: 3000000, percentile50: 4200000, percentile75: 6000000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.6 },

        // ─── Data Scientist ─────────────────────────────
        { roleTitle: 'Data Scientist', experienceMin: 0, experienceMax: 3, locationId: bangalore.id, percentile25: 600000, percentile50: 900000, percentile75: 1400000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Data Scientist', experienceMin: 3, experienceMax: 7, locationId: bangalore.id, percentile25: 1400000, percentile50: 2100000, percentile75: 3200000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.6 },
        { roleTitle: 'Data Scientist', experienceMin: 0, experienceMax: 3, locationId: hyderabad.id, percentile25: 550000, percentile50: 850000, percentile75: 1300000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },

        // ─── Product Manager ────────────────────────────
        { roleTitle: 'Product Manager', experienceMin: 3, experienceMax: 7, locationId: bangalore.id, percentile25: 1800000, percentile50: 2700000, percentile75: 4000000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.6 },
        { roleTitle: 'Product Manager', experienceMin: 3, experienceMax: 7, locationId: mumbai.id, percentile25: 1700000, percentile50: 2500000, percentile75: 3800000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.6 },

        // ─── DevOps Engineer ────────────────────────────
        { roleTitle: 'DevOps Engineer', experienceMin: 2, experienceMax: 5, locationId: bangalore.id, percentile25: 1000000, percentile50: 1600000, percentile75: 2200000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'DevOps Engineer', experienceMin: 2, experienceMax: 5, locationId: pune.id, percentile25: 900000, percentile50: 1400000, percentile75: 2000000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },

        // ─── Business Analyst ───────────────────────────
        { roleTitle: 'Business Analyst', experienceMin: 0, experienceMax: 3, locationId: mumbai.id, percentile25: 400000, percentile50: 600000, percentile75: 900000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Business Analyst', experienceMin: 3, experienceMax: 7, locationId: mumbai.id, percentile25: 800000, percentile50: 1200000, percentile75: 1800000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },

        // ─── HR Manager ─────────────────────────────────
        { roleTitle: 'HR Manager', experienceMin: 5, experienceMax: 10, locationId: mumbai.id, percentile25: 1000000, percentile50: 1500000, percentile75: 2200000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.6 },
        { roleTitle: 'HR Manager', experienceMin: 5, experienceMax: 10, locationId: delhi.id, percentile25: 950000, percentile50: 1400000, percentile75: 2100000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.6 },

        // ─── QA Engineer ────────────────────────────────
        { roleTitle: 'QA Engineer', experienceMin: 0, experienceMax: 3, locationId: pune.id, percentile25: 350000, percentile50: 500000, percentile75: 750000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'QA Engineer', experienceMin: 3, experienceMax: 7, locationId: chennai.id, percentile25: 700000, percentile50: 1000000, percentile75: 1500000, source: 'AmbitionBox/Glassdoor Aggregated Q1 2025', confidenceScore: 0.65 },
    ];

    const effectiveDate = new Date('2025-01-01');

    let count = 0;
    for (const b of benchmarks) {
        const existing = await prisma.salaryBenchmark.findFirst({
            where: {
                roleTitle: b.roleTitle,
                experienceMin: b.experienceMin,
                experienceMax: b.experienceMax,
                locationId: b.locationId,
            },
        });

        if (!existing) {
            await prisma.salaryBenchmark.create({
                data: { ...b, effectiveDate },
            });
            count++;
        }
    }

    logger.info(`Seeded ${count} new salary benchmarks (${benchmarks.length} total defined)`);
}
