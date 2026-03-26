const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('═══════════════════════════════════════');
    console.log('  Salary View — Database Seeding');
    console.log('═══════════════════════════════════════');

    // ─── Tax Slabs FY 2025-26 ──────────────────────────────
    console.log('Seeding tax slabs...');
    const slabs = [
        { fyYear: '2025-26', regime: 'NEW', minIncome: 0, maxIncome: 400000, rate: 0, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 400001, maxIncome: 800000, rate: 5, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 800001, maxIncome: 1200000, rate: 10, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 1200001, maxIncome: 1600000, rate: 15, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 1600001, maxIncome: 2000000, rate: 20, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 2000001, maxIncome: 2400000, rate: 25, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'NEW', minIncome: 2400001, maxIncome: null, rate: 30, cessRate: 4, standardDeduction: 75000, rebateLimit: 1200000 },
        { fyYear: '2025-26', regime: 'OLD', minIncome: 0, maxIncome: 250000, rate: 0, cessRate: 4, standardDeduction: 50000, rebateLimit: 500000 },
        { fyYear: '2025-26', regime: 'OLD', minIncome: 250001, maxIncome: 500000, rate: 5, cessRate: 4, standardDeduction: 50000, rebateLimit: 500000 },
        { fyYear: '2025-26', regime: 'OLD', minIncome: 500001, maxIncome: 1000000, rate: 20, cessRate: 4, standardDeduction: 50000, rebateLimit: 500000 },
        { fyYear: '2025-26', regime: 'OLD', minIncome: 1000001, maxIncome: null, rate: 30, cessRate: 4, standardDeduction: 50000, rebateLimit: 500000 },
    ];

    for (const slab of slabs) {
        await prisma.taxSlab.upsert({
            where: { fyYear_regime_minIncome: { fyYear: slab.fyYear, regime: slab.regime, minIncome: slab.minIncome } },
            update: slab,
            create: slab,
        });
    }
    console.log(`  ✓ ${slabs.length} tax slabs seeded`);

    // ─── Pincodes ──────────────────────────────────────────
    console.log('Seeding pincodes...');
    const pincodes = [
        { pincode: '400001', locality: 'Mumbai GPO', district: 'Mumbai', state: 'Maharashtra', region: 'Western' },
        { pincode: '400050', locality: 'Bandra West', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '400059', locality: 'Andheri East', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '400076', locality: 'Powai', district: 'Mumbai Suburban', state: 'Maharashtra', region: 'Western' },
        { pincode: '411001', locality: 'Pune GPO', district: 'Pune', state: 'Maharashtra', region: 'Western' },
        { pincode: '411014', locality: 'Hinjewadi', district: 'Pune', state: 'Maharashtra', region: 'Western' },
        { pincode: '110001', locality: 'Connaught Place', district: 'New Delhi', state: 'Delhi', region: 'Northern' },
        { pincode: '110017', locality: 'Hauz Khas', district: 'South Delhi', state: 'Delhi', region: 'Northern' },
        { pincode: '122001', locality: 'Gurgaon', district: 'Gurugram', state: 'Haryana', region: 'Northern' },
        { pincode: '122002', locality: 'Cyber City', district: 'Gurugram', state: 'Haryana', region: 'Northern' },
        { pincode: '201301', locality: 'Noida Sector 1', district: 'Gautam Buddha Nagar', state: 'Uttar Pradesh', region: 'Northern' },
        { pincode: '560001', locality: 'Bangalore GPO', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '560034', locality: 'Koramangala', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '560066', locality: 'Electronic City', district: 'Bangalore Urban', state: 'Karnataka', region: 'Southern' },
        { pincode: '500001', locality: 'Hyderabad GPO', district: 'Hyderabad', state: 'Telangana', region: 'Southern' },
        { pincode: '500081', locality: 'HITEC City', district: 'Hyderabad', state: 'Telangana', region: 'Southern' },
        { pincode: '600001', locality: 'Chennai GPO', district: 'Chennai', state: 'Tamil Nadu', region: 'Southern' },
        { pincode: '600096', locality: 'OMR Sholinganallur', district: 'Chennai', state: 'Tamil Nadu', region: 'Southern' },
        { pincode: '700001', locality: 'Kolkata GPO', district: 'Kolkata', state: 'West Bengal', region: 'Eastern' },
        { pincode: '380001', locality: 'Ahmedabad GPO', district: 'Ahmedabad', state: 'Gujarat', region: 'Western' },
    ];

    let pincodeCount = 0;
    for (const p of pincodes) {
        const existing = await prisma.pincode.findFirst({ where: { pincode: p.pincode, locality: p.locality } });
        if (!existing) { await prisma.pincode.create({ data: p }); pincodeCount++; }
    }
    console.log(`  ✓ ${pincodeCount} pincodes seeded`);

    // ─── Salary Benchmarks ─────────────────────────────────
    console.log('Seeding salary benchmarks...');
    const mumbai = await prisma.pincode.findFirst({ where: { pincode: '400001' } });
    const delhi = await prisma.pincode.findFirst({ where: { pincode: '110001' } });
    const bangalore = await prisma.pincode.findFirst({ where: { pincode: '560001' } });
    const hyderabad = await prisma.pincode.findFirst({ where: { pincode: '500001' } });
    const pune = await prisma.pincode.findFirst({ where: { pincode: '411001' } });
    const chennai = await prisma.pincode.findFirst({ where: { pincode: '600001' } });

    const benchmarks = [
        { roleTitle: 'Software Engineer', experienceMin: 0, experienceMax: 2, locationId: bangalore.id, percentile25: 500000, percentile50: 700000, percentile75: 1000000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 0, experienceMax: 2, locationId: mumbai.id, percentile25: 450000, percentile50: 650000, percentile75: 950000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 2, experienceMax: 5, locationId: bangalore.id, percentile25: 900000, percentile50: 1400000, percentile75: 2000000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'Software Engineer', experienceMin: 5, experienceMax: 10, locationId: bangalore.id, percentile25: 1800000, percentile50: 2500000, percentile75: 3500000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Senior Software Engineer', experienceMin: 5, experienceMax: 8, locationId: bangalore.id, percentile25: 2000000, percentile50: 3000000, percentile75: 4200000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Senior Software Engineer', experienceMin: 5, experienceMax: 8, locationId: mumbai.id, percentile25: 1900000, percentile50: 2800000, percentile75: 4000000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Data Scientist', experienceMin: 0, experienceMax: 3, locationId: bangalore.id, percentile25: 600000, percentile50: 900000, percentile75: 1400000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Data Scientist', experienceMin: 3, experienceMax: 7, locationId: hyderabad.id, percentile25: 1400000, percentile50: 2100000, percentile75: 3200000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.6 },
        { roleTitle: 'Product Manager', experienceMin: 3, experienceMax: 7, locationId: bangalore.id, percentile25: 1800000, percentile50: 2700000, percentile75: 4000000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.6 },
        { roleTitle: 'DevOps Engineer', experienceMin: 2, experienceMax: 5, locationId: pune.id, percentile25: 900000, percentile50: 1400000, percentile75: 2000000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.65 },
        { roleTitle: 'Business Analyst', experienceMin: 0, experienceMax: 3, locationId: mumbai.id, percentile25: 400000, percentile50: 600000, percentile75: 900000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.7 },
        { roleTitle: 'HR Manager', experienceMin: 5, experienceMax: 10, locationId: delhi.id, percentile25: 950000, percentile50: 1400000, percentile75: 2100000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.6 },
        { roleTitle: 'QA Engineer', experienceMin: 0, experienceMax: 3, locationId: chennai.id, percentile25: 350000, percentile50: 500000, percentile75: 750000, source: 'AmbitionBox/Glassdoor Q1 2025', confidenceScore: 0.7 },
    ];

    const effectiveDate = new Date('2025-01-01');
    let bmCount = 0;
    for (const b of benchmarks) {
        const existing = await prisma.salaryBenchmark.findFirst({
            where: { roleTitle: b.roleTitle, experienceMin: b.experienceMin, experienceMax: b.experienceMax, locationId: b.locationId },
        });
        if (!existing) { await prisma.salaryBenchmark.create({ data: { ...b, effectiveDate } }); bmCount++; }
    }
    console.log(`  ✓ ${bmCount} benchmarks seeded`);

    console.log('═══════════════════════════════════════');
    console.log('  ✅ All seeds completed!');
    console.log('═══════════════════════════════════════');
}

main()
    .catch(e => { console.error('Seed failed:', e); process.exit(1); })
    .finally(() => prisma.$disconnect());
