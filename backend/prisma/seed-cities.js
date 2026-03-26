// Enhanced seed script that adds more cross-city benchmarks
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Seeding additional cross-city benchmarks...');

    // Get all city locations
    const cities = {};
    const cityPins = ['400001', '560001', '110001', '500001', '411001', '600001', '122001', '201301', '700001', '380001'];
    for (const pin of cityPins) {
        const loc = await prisma.pincode.findFirst({ where: { pincode: pin } });
        if (loc) cities[pin] = loc;
    }

    const roles = [
        // Software Engineer across all cities
        { role: 'Software Engineer', exp: [2, 5], base25: 800000, base50: 1300000, base75: 1900000 },
        { role: 'Software Engineer', exp: [5, 10], base25: 1600000, base50: 2300000, base75: 3200000 },
        { role: 'Senior Software Engineer', exp: [5, 8], base25: 1800000, base50: 2800000, base75: 4000000 },
        { role: 'Full Stack Developer', exp: [1, 4], base25: 600000, base50: 1000000, base75: 1500000 },
        { role: 'Full Stack Developer', exp: [4, 8], base25: 1400000, base50: 2200000, base75: 3200000 },
        { role: 'Data Scientist', exp: [1, 4], base25: 700000, base50: 1100000, base75: 1700000 },
        { role: 'Data Analyst', exp: [0, 3], base25: 350000, base50: 550000, base75: 800000 },
        { role: 'Product Manager', exp: [3, 7], base25: 1500000, base50: 2400000, base75: 3600000 },
        { role: 'DevOps Engineer', exp: [2, 5], base25: 800000, base50: 1300000, base75: 1900000 },
        { role: 'Business Analyst', exp: [1, 4], base25: 400000, base50: 650000, base75: 950000 },
        { role: 'QA Engineer', exp: [0, 3], base25: 350000, base50: 520000, base75: 780000 },
        { role: 'QA Engineer', exp: [3, 6], base25: 650000, base50: 950000, base75: 1400000 },
    ];

    // City premium multipliers
    const cityMultiplier = {
        '560001': 1.15,  // Bangalore — highest for tech
        '400001': 1.10,  // Mumbai — high COL
        '110001': 1.05,  // Delhi
        '122001': 1.12,  // Gurugram — MNC hub
        '500001': 1.00,  // Hyderabad — moderate
        '411001': 0.95,  // Pune
        '600001': 0.90,  // Chennai
        '201301': 1.00,  // Noida
        '700001': 0.85,  // Kolkata
        '380001': 0.80,  // Ahmedabad
    };

    const effectiveDate = new Date('2025-01-01');
    let count = 0;

    for (const r of roles) {
        for (const [pin, loc] of Object.entries(cities)) {
            const mult = cityMultiplier[pin] || 1.0;
            const data = {
                roleTitle: r.role,
                experienceMin: r.exp[0],
                experienceMax: r.exp[1],
                locationId: loc.id,
                percentile25: Math.round(r.base25 * mult),
                percentile50: Math.round(r.base50 * mult),
                percentile75: Math.round(r.base75 * mult),
                source: 'AmbitionBox/Glassdoor Q1 2025',
                confidenceScore: 0.65,
                effectiveDate,
            };

            const existing = await prisma.salaryBenchmark.findFirst({
                where: { roleTitle: data.roleTitle, experienceMin: data.experienceMin, experienceMax: data.experienceMax, locationId: data.locationId },
            });
            if (!existing) {
                await prisma.salaryBenchmark.create({ data });
                count++;
            }
        }
    }

    console.log(`✓ ${count} new cross-city benchmarks added`);
    console.log('Done!');
}

main()
    .catch(e => { console.error('Seed failed:', e); process.exit(1); })
    .finally(() => prisma.$disconnect());
