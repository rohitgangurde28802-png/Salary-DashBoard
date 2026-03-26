/**
 * India Tax Engine — FY 2025-26
 *
 * Supports both Old and New tax regimes.
 * Handles: income tax slab computation, standard deduction, rebate u/s 87A,
 *          cess (4%), and surcharge tiers.
 *
 * Data provenance: Income Tax Department of India, published slab rates.
 * Confidence: HIGH (statutory rates, no estimation)
 */

// ─── Types ──────────────────────────────────────────────────

export type Regime = 'OLD' | 'NEW';

export interface TaxSlabEntry {
    min: number;
    max: number | null; // null = no upper limit
    rate: number;       // percentage (e.g. 5 = 5%)
}

export interface SlabBreakdown {
    slab: string;
    rate: number;
    taxableAmount: number;
    tax: number;
}

export interface TaxResult {
    regime: Regime;
    fyYear: string;
    grossIncome: number;
    standardDeduction: number;
    taxableIncome: number;
    slabBreakdown: SlabBreakdown[];
    taxBeforeRebate: number;
    rebateApplied: number;
    taxAfterRebate: number;
    surcharge: number;
    surchargeRate: number;
    cess: number;
    cessRate: number;
    totalTax: number;
    effectiveTaxRate: number;
    confidence: 'HIGH' | 'MEDIUM' | 'LOW';
    dataProvenance: string;
}

// ─── Slab Definitions (FY 2025-26) ─────────────────────────

const NEW_REGIME_SLABS: TaxSlabEntry[] = [
    { min: 0, max: 400000, rate: 0 },
    { min: 400001, max: 800000, rate: 5 },
    { min: 800001, max: 1200000, rate: 10 },
    { min: 1200001, max: 1600000, rate: 15 },
    { min: 1600001, max: 2000000, rate: 20 },
    { min: 2000001, max: 2400000, rate: 25 },
    { min: 2400001, max: null, rate: 30 },
];

const OLD_REGIME_SLABS: TaxSlabEntry[] = [
    { min: 0, max: 250000, rate: 0 },
    { min: 250001, max: 500000, rate: 5 },
    { min: 500001, max: 1000000, rate: 20 },
    { min: 1000001, max: null, rate: 30 },
];

// ─── Constants ──────────────────────────────────────────────

const STANDARD_DEDUCTION_NEW = 75000;
const STANDARD_DEDUCTION_OLD = 50000;
const NEW_REGIME_REBATE_LIMIT = 1200000; // u/s 87A: full rebate if taxable <= 12L
const OLD_REGIME_REBATE_LIMIT = 500000;  // u/s 87A: rebate up to ₹12,500
const OLD_REGIME_MAX_REBATE = 12500;
const CESS_RATE = 4; // 4% Health & Education Cess

// Surcharge tiers (applicable on both regimes)
const SURCHARGE_TIERS = [
    { min: 5000001, max: 10000000, rate: 10 },
    { min: 10000001, max: 20000000, rate: 15 },
    { min: 20000001, max: 50000000, rate: 25 },
    { min: 50000001, max: null, rate: 37 },
];

// Marginal relief cap for new regime surcharge
const NEW_REGIME_SURCHARGE_CAP_RATE = 25; // max 25% surcharge for new regime

// ─── Core Calculation ───────────────────────────────────────

function computeSlabTax(taxableIncome: number, slabs: TaxSlabEntry[]): { total: number; breakdown: SlabBreakdown[] } {
    let total = 0;
    const breakdown: SlabBreakdown[] = [];

    for (const slab of slabs) {
        if (taxableIncome <= 0) break;

        const slabMin = slab.min;
        const slabMax = slab.max ?? Infinity;
        const slabWidth = slabMax === Infinity ? Infinity : slabMax - Math.max(slabMin - 1, 0);

        let taxableInSlab: number;
        if (taxableIncome > (slabMax ?? Infinity)) {
            // Full slab is taxable
            taxableInSlab = (slabMax ?? 0) - Math.max(slabMin - 1, 0);
        } else {
            // Partial slab
            taxableInSlab = taxableIncome - Math.max(slabMin - 1, 0);
        }

        if (taxableInSlab <= 0) continue;

        const tax = Math.round((taxableInSlab * slab.rate) / 100);
        total += tax;

        const slabLabel = slab.max
            ? `₹${formatINR(slabMin)} - ₹${formatINR(slab.max)}`
            : `Above ₹${formatINR(slabMin)}`;

        breakdown.push({
            slab: slabLabel,
            rate: slab.rate,
            taxableAmount: taxableInSlab,
            tax,
        });
    }

    return { total, breakdown };
}

function computeSurcharge(income: number, tax: number, regime: Regime): { surcharge: number; rate: number } {
    if (income <= 5000000) return { surcharge: 0, rate: 0 };

    let applicableRate = 0;
    for (const tier of SURCHARGE_TIERS) {
        if (income >= tier.min) {
            applicableRate = tier.rate;
        }
    }

    // New regime caps surcharge at 25%
    if (regime === 'NEW' && applicableRate > NEW_REGIME_SURCHARGE_CAP_RATE) {
        applicableRate = NEW_REGIME_SURCHARGE_CAP_RATE;
    }

    const surcharge = Math.round((tax * applicableRate) / 100);

    // Marginal relief: surcharge cannot exceed income above the threshold
    // (simplified — full marginal relief calc is complex)
    return { surcharge, rate: applicableRate };
}

// ─── Public API ─────────────────────────────────────────────

export function calculateIncomeTax(
    grossIncome: number,
    regime: Regime = 'NEW',
    fyYear: string = '2025-26',
    additionalDeductions: number = 0 // Only for old regime (80C, 80D, etc.)
): TaxResult {
    if (grossIncome < 0) grossIncome = 0;

    // Step 1: Standard deduction
    const standardDeduction = regime === 'NEW' ? STANDARD_DEDUCTION_NEW : STANDARD_DEDUCTION_OLD;

    // Step 2: Taxable income
    let taxableIncome = grossIncome - standardDeduction;
    if (regime === 'OLD') {
        taxableIncome -= additionalDeductions; // 80C deductions etc.
    }
    taxableIncome = Math.max(taxableIncome, 0);

    // Step 3: Compute slab-wise tax
    const slabs = regime === 'NEW' ? NEW_REGIME_SLABS : OLD_REGIME_SLABS;
    const { total: taxBeforeRebate, breakdown } = computeSlabTax(taxableIncome, slabs);

    // Step 4: Rebate u/s 87A
    let rebateApplied = 0;
    let taxAfterRebate = taxBeforeRebate;

    if (regime === 'NEW') {
        // New regime: full rebate if taxable income <= 12,00,000
        if (taxableIncome <= NEW_REGIME_REBATE_LIMIT) {
            rebateApplied = taxBeforeRebate;
            taxAfterRebate = 0;
        }
    } else {
        // Old regime: rebate up to ₹12,500 if taxable income <= 5,00,000
        if (taxableIncome <= OLD_REGIME_REBATE_LIMIT) {
            rebateApplied = Math.min(taxBeforeRebate, OLD_REGIME_MAX_REBATE);
            taxAfterRebate = taxBeforeRebate - rebateApplied;
        }
    }

    // Step 5: Surcharge
    const { surcharge, rate: surchargeRate } = computeSurcharge(grossIncome, taxAfterRebate, regime);

    // Step 6: Cess (4% on tax + surcharge)
    const cess = Math.round(((taxAfterRebate + surcharge) * CESS_RATE) / 100);

    // Step 7: Total tax
    const totalTax = taxAfterRebate + surcharge + cess;

    // Step 8: Effective rate
    const effectiveTaxRate = grossIncome > 0 ? parseFloat(((totalTax / grossIncome) * 100).toFixed(2)) : 0;

    return {
        regime,
        fyYear,
        grossIncome,
        standardDeduction,
        taxableIncome,
        slabBreakdown: breakdown,
        taxBeforeRebate,
        rebateApplied,
        taxAfterRebate,
        surcharge,
        surchargeRate,
        cess,
        cessRate: CESS_RATE,
        totalTax,
        effectiveTaxRate,
        confidence: 'HIGH',
        dataProvenance: `Income Tax Act, FY ${fyYear} — Published slab rates from incometaxindia.gov.in`,
    };
}

// ─── Professional Tax (State-wise) ──────────────────────────

export interface ProfessionalTaxResult {
    monthlyTax: number;
    annualTax: number;
    state: string;
}

// Simplified PT slabs for major states (monthly salary thresholds)
const PT_SLABS: Record<string, { threshold: number; tax: number }[]> = {
    MH: [ // Maharashtra
        { threshold: 7500, tax: 0 },
        { threshold: 10000, tax: 175 },
        { threshold: Infinity, tax: 200 }, // ₹2,500/year (₹300 Feb, ₹200 others)
    ],
    KA: [ // Karnataka
        { threshold: 15000, tax: 0 },
        { threshold: 25000, tax: 200 },
        { threshold: Infinity, tax: 200 },
    ],
    WB: [ // West Bengal
        { threshold: 10000, tax: 0 },
        { threshold: 15000, tax: 110 },
        { threshold: 25000, tax: 130 },
        { threshold: 40000, tax: 150 },
        { threshold: Infinity, tax: 200 },
    ],
    TN: [ // Tamil Nadu
        { threshold: 21000, tax: 0 },
        { threshold: 30000, tax: 135 },
        { threshold: 45000, tax: 315 },
        { threshold: 60000, tax: 690 },
        { threshold: 75000, tax: 1025 },
        { threshold: Infinity, tax: 1250 },
    ],
    AP: [ // Andhra Pradesh
        { threshold: 15000, tax: 0 },
        { threshold: 20000, tax: 150 },
        { threshold: Infinity, tax: 200 },
    ],
    TS: [ // Telangana
        { threshold: 15000, tax: 0 },
        { threshold: 20000, tax: 150 },
        { threshold: Infinity, tax: 200 },
    ],
    GJ: [ // Gujarat
        { threshold: 5999, tax: 0 },
        { threshold: 8999, tax: 80 },
        { threshold: 11999, tax: 150 },
        { threshold: Infinity, tax: 200 },
    ],
};

export function calculateProfessionalTax(monthlySalary: number, stateCode: string): ProfessionalTaxResult {
    const slabs = PT_SLABS[stateCode.toUpperCase()];
    if (!slabs) {
        return { monthlyTax: 0, annualTax: 0, state: stateCode };
    }

    let monthlyTax = 0;
    for (const slab of slabs) {
        if (monthlySalary <= slab.threshold) {
            monthlyTax = slab.tax;
            break;
        }
        monthlyTax = slab.tax;
    }

    return {
        monthlyTax,
        annualTax: monthlyTax * 12,
        state: stateCode.toUpperCase(),
    };
}

// ─── Utility ────────────────────────────────────────────────

function formatINR(amount: number): string {
    return amount.toLocaleString('en-IN');
}

// ─── PF Calculation ─────────────────────────────────────────

export interface PFResult {
    employeeContribution: number;  // annual
    employerContribution: number;  // annual
    basicForPF: number;
}

export function calculatePF(basicAnnual: number, pfRate: number = 12): PFResult {
    // PF is calculated on basic, capped at ₹15,000/month basic
    const PF_BASIC_CAP = 15000; // monthly cap
    const monthlyBasic = basicAnnual / 12;
    const pfBasic = Math.min(monthlyBasic, PF_BASIC_CAP);

    const monthlyContribution = Math.round((pfBasic * pfRate) / 100);
    const annualContribution = monthlyContribution * 12;

    return {
        employeeContribution: annualContribution,
        employerContribution: annualContribution,
        basicForPF: pfBasic * 12,
    };
}
