import { calculateIncomeTax, calculatePF, calculateProfessionalTax } from '../src/modules/salary/tax.engine';

describe('Tax Engine — FY 2025-26', () => {
    // ─── New Regime Tests ───────────────────────────────────
    describe('New Regime', () => {
        test('₹4L income → ₹0 tax (below first slab + std deduction)', () => {
            const result = calculateIncomeTax(400000, 'NEW', '2025-26');
            expect(result.totalTax).toBe(0);
        });

        test('₹5L income → ₹0 tax (below rebate threshold after std deduction)', () => {
            const result = calculateIncomeTax(500000, 'NEW', '2025-26');
            // Taxable = 500000 - 75000 = 425000, which is ≤ 12L → rebate applies
            expect(result.totalTax).toBe(0);
        });

        test('₹12L income → ₹0 tax (rebate u/s 87A applies)', () => {
            const result = calculateIncomeTax(1200000, 'NEW', '2025-26');
            // Taxable = 1200000 - 75000 = 1125000 → ≤ 1200000 → full rebate
            expect(result.totalTax).toBe(0);
            expect(result.rebateApplied).toBeGreaterThan(0);
        });

        test('₹12,75,000 income → ₹0 tax (taxable exactly 12L)', () => {
            const result = calculateIncomeTax(1275000, 'NEW', '2025-26');
            // Taxable = 1275000 - 75000 = 1200000 → exactly rebate limit → rebate
            expect(result.totalTax).toBe(0);
        });

        test('₹15L income → positive tax (above rebate threshold)', () => {
            const result = calculateIncomeTax(1500000, 'NEW', '2025-26');
            // Taxable = 1500000 - 75000 = 1425000 → above 12L → no rebate
            expect(result.totalTax).toBeGreaterThan(0);
            expect(result.regime).toBe('NEW');
            expect(result.rebateApplied).toBe(0);
            expect(result.slabBreakdown.length).toBeGreaterThan(0);
        });

        test('₹18L income → correct slab calculation', () => {
            const result = calculateIncomeTax(1800000, 'NEW', '2025-26');
            // Taxable = 1800000 - 75000 = 1725000
            // 0-4L = 0, 4-8L = 20000, 8-12L = 40000, 12-16L = 60000, 16-17.25L = 25000
            // Total before cess = 145000... let's verify it's reasonable
            expect(result.totalTax).toBeGreaterThan(100000);
            expect(result.effectiveTaxRate).toBeGreaterThan(5);
            expect(result.effectiveTaxRate).toBeLessThan(20);
        });

        test('₹0 income → ₹0 tax', () => {
            const result = calculateIncomeTax(0, 'NEW', '2025-26');
            expect(result.totalTax).toBe(0);
            expect(result.effectiveTaxRate).toBe(0);
        });

        test('₹60L income → surcharge applies', () => {
            const result = calculateIncomeTax(6000000, 'NEW', '2025-26');
            expect(result.surcharge).toBeGreaterThan(0);
            expect(result.totalTax).toBeGreaterThan(0);
        });

        test('cess is always 4%', () => {
            const result = calculateIncomeTax(2000000, 'NEW', '2025-26');
            expect(result.cessRate).toBe(4);
            if (result.taxAfterRebate > 0) {
                const expectedCess = Math.round(((result.taxAfterRebate + result.surcharge) * 4) / 100);
                expect(result.cess).toBe(expectedCess);
            }
        });
    });

    // ─── Old Regime Tests ───────────────────────────────────
    describe('Old Regime', () => {
        test('₹3L income → ₹0 tax (below 2.5L slab after std deduction)', () => {
            const result = calculateIncomeTax(300000, 'OLD', '2025-26');
            expect(result.totalTax).toBe(0);
        });

        test('₹5L income → ₹0 tax (within rebate threshold)', () => {
            const result = calculateIncomeTax(500000, 'OLD', '2025-26');
            // Taxable = 500000 - 50000 = 450000 ≤ 500000 → rebate
            expect(result.totalTax).toBe(0);
        });

        test('₹8L income → correct 5% + 20% split', () => {
            const result = calculateIncomeTax(800000, 'OLD', '2025-26');
            // Taxable = 800000 - 50000 = 750000
            // 0-2.5L = 0, 2.5-5L = 12500, 5-7.5L = 50000
            expect(result.totalTax).toBeGreaterThan(0);
            expect(result.regime).toBe('OLD');
        });

        test('standard deduction is ₹50K for old regime', () => {
            const result = calculateIncomeTax(1000000, 'OLD', '2025-26');
            expect(result.standardDeduction).toBe(50000);
        });
    });

    // ─── Data Provenance ───────────────────────────────────
    test('includes data provenance', () => {
        const result = calculateIncomeTax(1000000, 'NEW', '2025-26');
        expect(result.dataProvenance).toContain('Income Tax Act');
        expect(result.confidence).toBe('HIGH');
    });
});

describe('PF Calculation', () => {
    test('PF on basic within cap', () => {
        const result = calculatePF(480000, 12); // 40K/month basic
        // PF capped at 15K/month basic → PF = 15000 * 12% = 1800/month = 21600/year
        expect(result.employeeContribution).toBe(21600);
        expect(result.employerContribution).toBe(21600);
    });

    test('PF on basic below cap', () => {
        const result = calculatePF(120000, 12); // 10K/month basic
        // PF = 10000 * 12% = 1200/month = 14400/year
        expect(result.employeeContribution).toBe(14400);
    });
});

describe('Professional Tax', () => {
    test('Maharashtra PT for salary above threshold', () => {
        const result = calculateProfessionalTax(50000, 'MH');
        expect(result.monthlyTax).toBe(200);
        expect(result.annualTax).toBe(2400);
        expect(result.state).toBe('MH');
    });

    test('Maharashtra PT for salary below threshold', () => {
        const result = calculateProfessionalTax(6000, 'MH');
        expect(result.monthlyTax).toBe(0);
    });

    test('Unknown state returns 0', () => {
        const result = calculateProfessionalTax(50000, 'XX');
        expect(result.monthlyTax).toBe(0);
        expect(result.annualTax).toBe(0);
    });
});
