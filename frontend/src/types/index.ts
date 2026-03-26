// ─── API Response Types ─────────────────────────────────

export interface User {
    id: string;
    email: string;
    name: string;
    role: 'ADMIN' | 'HR' | 'EMPLOYEE';
    createdAt: string;
}

export interface AuthResponse {
    user: User;
    accessToken: string;
}

// ─── Salary Types ───────────────────────────────────────

export interface SalaryCalculateInput {
    grossSalary: number;
    basicPercent: number;
    hraPercent: number;
    daPercent: number;
    specialAllowances?: number;
    pfPercent: number;
    pincode?: string;
    regime: 'OLD' | 'NEW';
    fyYear: string;
    additionalDeductions?: number;
}

export interface SlabBreakdown {
    slab: string;
    rate: number;
    taxableAmount: number;
    tax: number;
}

export interface SalaryBreakdownResult {
    gross: number;
    components: {
        basic: number;
        hra: number;
        da: number;
        specialAllowances: number;
    };
    deductions: {
        pfEmployee: number;
        pfEmployer: number;
        professionalTax: number;
        incomeTax: number;
        cess: number;
        surcharge: number;
        totalDeductions: number;
    };
    netAnnual: number;
    netMonthly: number;
    effectiveTaxRate: number;
    regime: string;
    fyYear: string;
    taxSlabBreakdown: SlabBreakdown[];
    pfDetails: {
        employeeAnnual: number;
        employerAnnual: number;
        basicForPF: number;
    };
    professionalTaxDetails: {
        monthly: number;
        annual: number;
        state: string;
    };
    confidence: {
        tax: string;
        benchmarks: string;
    };
    dataProvenance: {
        taxSource: string;
        updated: string;
    };
}

// ─── Location Types ─────────────────────────────────────

export interface PincodeLocation {
    id: string;
    pincode: string;
    locality: string;
    district: string;
    state: string;
    region: string;
}

// ─── Benchmark Types ────────────────────────────────────

export interface SalaryBenchmark {
    id: string;
    roleTitle: string;
    experienceMin: number;
    experienceMax: number;
    locationId: string;
    percentile25: number;
    percentile50: number;
    percentile75: number;
    source: string;
    confidenceScore: number;
    effectiveDate: string;
    location?: PincodeLocation;
}

// ─── Resume Types ───────────────────────────────────────

export interface ResumeData {
    id: string;
    fileName: string;
    extractedRoles: string[] | null;
    extractedSkills: string[] | null;
    experienceYears: number | null;
    status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
    parsedAt: string | null;
    createdAt: string;
}
