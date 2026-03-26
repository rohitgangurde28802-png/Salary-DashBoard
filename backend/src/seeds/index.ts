import prisma from '../config/database';
import logger from '../utils/logger';
import { seedTaxSlabs } from './taxSlabs.seed';
import { seedPincodes } from './pincodes.seed';
import { seedBenchmarks } from './benchmarks.seed';

async function main() {
    logger.info('═══════════════════════════════════════');
    logger.info('  Salary View — Database Seeding');
    logger.info('═══════════════════════════════════════');

    try {
        // Order matters: pincodes before benchmarks (FK dependency)
        await seedTaxSlabs();
        await seedPincodes();
        await seedBenchmarks();

        logger.info('═══════════════════════════════════════');
        logger.info('  All seeds completed successfully!');
        logger.info('═══════════════════════════════════════');
    } catch (error) {
        logger.error('Seeding failed:', error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    });
