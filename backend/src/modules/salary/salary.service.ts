import prisma from '../../config/database';
import { createAuditLog } from '../../utils/auditTrail';
import { calculateIncomeTax, calculatePF, calculateProfessionalTax, Regime } from './tax.engine';
import { SalaryCalculateInput } from './salary.schema';

// ─── Types ──────────────────────────────────────────────────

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
    taxSlabBreakdown: any[];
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

// ─── Core Salary Calculator ─────────────────────────────────

export async function calculateSalaryBreakdown(
    input: SalaryCalculateInput,
    userId?: string,
    ipAddress?: string
): Promise<SalaryBreakdownResult> {
    const {
        grossSalary,
        basicPercent = 40,
        hraPercent = 20,
        daPercent = 10,
        pfPercent = 12,
        regime = 'NEW',
        fyYear = '2025-26',
        pincode,
        additionalDeductions = 0,
    } = input;

    // Step 1: Split gross into components
    const basic = Math.round((grossSalary * basicPercent) / 100);
    const hra = Math.round((grossSalary * hraPercent) / 100);
    const da = Math.round((grossSalary * daPercent) / 100);
    const computedSpecial = input.specialAllowances !== undefined
        ? input.specialAllowances
        : grossSalary - basic - hra - da;
    const specialAllowances = Math.max(computedSpecial, 0);

    // Step 2: PF calculation
    const pfResult = calculatePF(basic, pfPercent);

    // Step 3: Professional Tax (lookup state from pincode)
    let ptResult = { monthlyTax: 0, annualTax: 0, state: 'N/A' };
    if (pincode) {
        const location = await prisma.pincode.findFirst({ where: { pincode } });
        if (location) {
            const stateCode = getStateCode(location.state);
            ptResult = calculateProfessionalTax(grossSalary / 12, stateCode);
        }
    }

    // Step 4: Income Tax
    // Taxable income for IT = gross - PF employee contribution (exempt under both regimes)
    const incomeForTax = grossSalary - pfResult.employeeContribution;
    const taxResult = calculateIncomeTax(incomeForTax, regime as Regime, fyYear, additionalDeductions);

    // Step 5: Net salary
    const totalDeductions = pfResult.employeeContribution + ptResult.annualTax + taxResult.totalTax;
    const netAnnual = grossSalary - totalDeductions;
    const netMonthly = Math.round(netAnnual / 12);

    // Step 6: Build result
    const result: SalaryBreakdownResult = {
        gross: grossSalary,
        components: {
            basic,
            hra,
            da,
            specialAllowances,
        },
        deductions: {
            pfEmployee: pfResult.employeeContribution,
            pfEmployer: pfResult.employerContribution,
            professionalTax: ptResult.annualTax,
            incomeTax: taxResult.taxAfterRebate,
            cess: taxResult.cess,
            surcharge: taxResult.surcharge,
            totalDeductions,
        },
        netAnnual,
        netMonthly,
        effectiveTaxRate: taxResult.effectiveTaxRate,
        regime,
        fyYear,
        taxSlabBreakdown: taxResult.slabBreakdown,
        pfDetails: {
            employeeAnnual: pfResult.employeeContribution,
            employerAnnual: pfResult.employerContribution,
            basicForPF: pfResult.basicForPF,
        },
        professionalTaxDetails: {
            monthly: ptResult.monthlyTax,
            annual: ptResult.annualTax,
            state: ptResult.state,
        },
        confidence: {
            tax: 'HIGH',
            benchmarks: 'MEDIUM',
        },
        dataProvenance: {
            taxSource: taxResult.dataProvenance,
            updated: '2025-04-01',
        },
    };

    // Step 7: Persist analysis if user is logged in
    if (userId) {
        const location = pincode ? await prisma.pincode.findFirst({ where: { pincode } }) : null;
        const analysis = await prisma.salaryAnalysis.create({
            data: {
                userId,
                grossSalary,
                basic,
                hra,
                da,
                specialAllowances,
                pfEmployee: pfResult.employeeContribution,
                pfEmployer: pfResult.employerContribution,
                professionalTax: ptResult.annualTax,
                incomeTax: taxResult.totalTax,
                cess: taxResult.cess,
                surcharge: taxResult.surcharge,
                netSalary: netAnnual,
                regime: regime as any,
                fyYear,
                locationId: location?.id,
            },
        });

        await createAuditLog({
            userId,
            action: 'SALARY_CALCULATED',
            entityType: 'SalaryAnalysis',
            entityId: analysis.id,
            newValue: { gross: grossSalary, net: netAnnual, regime },
            ipAddress,
        });
    }

    return result;
}

// ─── Benchmark Lookup ───────────────────────────────────────

export async function getSalaryBenchmarks(filters: {
    role?: string;
    pincode?: string;
    experience?: number;
    limit?: number;
}) {
    const where: any = {};

    if (filters.role) {
        where.roleTitle = { contains: filters.role };
    }

    if (filters.pincode) {
        const location = await prisma.pincode.findFirst({ where: { pincode: filters.pincode } });
        if (location) {
            where.locationId = location.id;
        }
    }

    if (filters.experience !== undefined) {
        where.experienceMin = { lte: filters.experience };
        where.experienceMax = { gte: filters.experience };
    }

    const benchmarks = await prisma.salaryBenchmark.findMany({
        where,
        include: { location: true },
        orderBy: { effectiveDate: 'desc' },
        take: filters.limit || 20,
    });

    return {
        benchmarks,
        count: benchmarks.length,
        confidence: benchmarks.length > 0 ? 'MEDIUM' : 'LOW',
        note: 'Salary benchmarks are aggregated from publicly available surveys and may not reflect exact market rates.',
    };
}

// ─── Salary History ─────────────────────────────────────────

export async function getUserSalaryHistory(userId: string) {
    return prisma.salaryAnalysis.findMany({
        where: { userId },
        include: { location: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
    });
}

// ─── Market Worth Calculator ────────────────────────────────

export async function calculateMarketWorth(resumeId: string, userId: string) {
    // 1. Fetch the parsed resume
    const resume = await prisma.resumeData.findFirst({
        where: { id: resumeId, userId },
    });

    if (!resume) {
        throw new Error('Resume not found');
    }

    if (resume.status !== 'COMPLETED') {
        throw new Error('Resume has not been parsed yet');
    }

    // Parse roles and skills from JSON strings (SQLite stores as string)
    const extractedRoles: string[] = resume.extractedRoles
        ? (typeof resume.extractedRoles === 'string' ? JSON.parse(resume.extractedRoles) : resume.extractedRoles)
        : [];
    const extractedSkills: string[] = resume.extractedSkills
        ? (typeof resume.extractedSkills === 'string' ? JSON.parse(resume.extractedSkills) : resume.extractedSkills)
        : [];
    const experienceYears = resume.experienceYears || 0;

    // 2. Search benchmarks for each extracted role
    const roleMatches: any[] = [];
    const allBenchmarks: any[] = [];

    for (const role of extractedRoles) {
        const benchmarks = await prisma.salaryBenchmark.findMany({
            where: {
                roleTitle: { contains: role },
                experienceMin: { lte: experienceYears },
                experienceMax: { gte: experienceYears },
            },
            include: { location: true },
            orderBy: { percentile50: 'desc' },
        });

        if (benchmarks.length > 0) {
            const medianSalaries = benchmarks.map(b => b.percentile50);
            const avgMedian = Math.round(medianSalaries.reduce((a, b) => a + b, 0) / medianSalaries.length);
            const minSalary = Math.min(...benchmarks.map(b => b.percentile25));
            const maxSalary = Math.max(...benchmarks.map(b => b.percentile75));

            roleMatches.push({
                role,
                matchCount: benchmarks.length,
                salaryRange: { min: minSalary, median: avgMedian, max: maxSalary },
                locations: benchmarks.map(b => ({
                    city: b.location?.locality || 'Unknown',
                    state: b.location?.state || '',
                    percentile25: b.percentile25,
                    percentile50: b.percentile50,
                    percentile75: b.percentile75,
                    confidence: b.confidenceScore,
                })),
                confidence: benchmarks.reduce((sum, b) => sum + b.confidenceScore, 0) / benchmarks.length,
            });

            allBenchmarks.push(...benchmarks);
        }
    }

    // 3. If no exact role matches, try broader search
    if (roleMatches.length === 0 && extractedRoles.length > 0) {
        // Try matching without experience filter
        for (const role of extractedRoles) {
            const benchmarks = await prisma.salaryBenchmark.findMany({
                where: { roleTitle: { contains: role } },
                include: { location: true },
                orderBy: { percentile50: 'desc' },
                take: 10,
            });

            if (benchmarks.length > 0) {
                const medianSalaries = benchmarks.map(b => b.percentile50);
                const avgMedian = Math.round(medianSalaries.reduce((a, b) => a + b, 0) / medianSalaries.length);

                roleMatches.push({
                    role,
                    matchCount: benchmarks.length,
                    salaryRange: {
                        min: Math.min(...benchmarks.map(b => b.percentile25)),
                        median: avgMedian,
                        max: Math.max(...benchmarks.map(b => b.percentile75)),
                    },
                    locations: benchmarks.map(b => ({
                        city: b.location?.locality || 'Unknown',
                        state: b.location?.state || '',
                        percentile25: b.percentile25,
                        percentile50: b.percentile50,
                        percentile75: b.percentile75,
                        confidence: b.confidenceScore,
                    })),
                    confidence: benchmarks.reduce((sum, b) => sum + b.confidenceScore, 0) / benchmarks.length,
                    note: 'Experience range not matched exactly — showing all available data for this role',
                });

                allBenchmarks.push(...benchmarks);
            }
        }
    }

    // 4. Calculate overall market worth
    let overallWorth = { min: 0, median: 0, max: 0 };
    let overallConfidence = 'LOW';

    if (roleMatches.length > 0) {
        // Weight by match count to favor roles with more data
        const totalMatches = roleMatches.reduce((sum, r) => sum + r.matchCount, 0);
        overallWorth = {
            min: Math.round(roleMatches.reduce((sum, r) => sum + r.salaryRange.min * r.matchCount, 0) / totalMatches),
            median: Math.round(roleMatches.reduce((sum, r) => sum + r.salaryRange.median * r.matchCount, 0) / totalMatches),
            max: Math.round(roleMatches.reduce((sum, r) => sum + r.salaryRange.max * r.matchCount, 0) / totalMatches),
        };

        const avgConfidence = roleMatches.reduce((sum, r) => sum + r.confidence, 0) / roleMatches.length;
        overallConfidence = avgConfidence >= 0.7 ? 'HIGH' : avgConfidence >= 0.5 ? 'MEDIUM' : 'LOW';
    }

    // 5. Skill premium estimation
    const highDemandSkills = ['react', 'python', 'aws', 'kubernetes', 'machine learning', 'typescript', 'golang', 'rust', 'docker', 'gcp'];
    const matchedHighDemand = extractedSkills.filter(s => highDemandSkills.includes(s.toLowerCase()));
    const skillPremiumPercent = Math.min(matchedHighDemand.length * 3, 15); // Up to 15% premium

    const adjustedWorth = {
        min: Math.round(overallWorth.min * (1 + skillPremiumPercent / 100)),
        median: Math.round(overallWorth.median * (1 + skillPremiumPercent / 100)),
        max: Math.round(overallWorth.max * (1 + skillPremiumPercent / 100)),
    };

    // Audit log
    await createAuditLog({
        userId,
        action: 'MARKET_WORTH_CALCULATED',
        entityType: 'ResumeData',
        entityId: resumeId,
        newValue: { estimatedMedian: adjustedWorth.median, rolesMatched: roleMatches.length },
    });

    return {
        resumeId,
        extractedProfile: {
            roles: extractedRoles,
            skills: extractedSkills,
            experienceYears,
        },
        marketWorth: adjustedWorth,
        baseWorth: overallWorth,
        skillPremium: {
            percent: skillPremiumPercent,
            matchedHighDemandSkills: matchedHighDemand,
            allExtractedSkills: extractedSkills,
        },
        roleBreakdown: roleMatches,
        summary: {
            estimatedAnnualCTC: `₹${(adjustedWorth.median / 100000).toFixed(1)}L - ₹${(adjustedWorth.max / 100000).toFixed(1)}L`,
            estimatedMonthlyCTC: `₹${Math.round(adjustedWorth.median / 12).toLocaleString('en-IN')} - ₹${Math.round(adjustedWorth.max / 12).toLocaleString('en-IN')}`,
            rolesMatched: roleMatches.length,
            dataPoints: allBenchmarks.length,
            confidence: overallConfidence,
        },
        dataProvenance: {
            source: 'AmbitionBox/Glassdoor aggregated surveys',
            period: 'Q1 2025',
            note: 'Market worth is estimated based on keyword-matched roles and experience. Actual salaries may vary based on company, negotiation, and specific skills.',
        },
    };
}

// ─── Multi-City Market Worth Comparison ─────────────────────

interface CityInput {
    pincode?: string;
    name?: string;
}

// Cost-of-living index relative to national average (1.0 = average)
const CITY_COST_INDEX: Record<string, number> = {
    'mumbai': 1.45, 'mumbai suburban': 1.40, 'mumbai gpo': 1.45,
    'bangalore urban': 1.25, 'bengaluru': 1.25,
    'new delhi': 1.30, 'south delhi': 1.35, 'delhi': 1.30,
    'gurugram': 1.25, 'gurgaon': 1.25,
    'hyderabad': 1.10,
    'pune': 1.15,
    'chennai': 1.15,
    'kolkata': 1.00,
    'ahmedabad': 0.95,
    'noida': 1.15, 'gautam buddha nagar': 1.15,
    'jaipur': 0.90,
    'chandigarh': 1.05,
    'kochi': 1.00,
    'indore': 0.85,
    'lucknow': 0.80,
};

// Job templates for generating realistic recommendations
const JOB_TEMPLATES: Record<string, Array<{ company: string; title: string; type: string; skills: string[]; salary?: string }>> = {
    'software engineer': [
        { company: 'TCS', title: 'Software Engineer', type: 'Full-time', skills: ['java', 'python', 'sql'] },
        { company: 'Infosys', title: 'Systems Engineer', type: 'Full-time', skills: ['javascript', 'react', 'node.js'] },
        { company: 'Wipro', title: 'Project Engineer', type: 'Full-time', skills: ['python', 'aws', 'docker'] },
        { company: 'Accenture', title: 'Application Developer', type: 'Full-time', skills: ['typescript', 'react', 'mongodb'] },
        { company: 'Cognizant', title: 'Programmer Analyst', type: 'Full-time', skills: ['java', 'spring', 'mysql'] },
        { company: 'HCLTech', title: 'Software Engineer', type: 'Full-time', skills: ['c++', 'python', 'linux'] },
    ],
    'senior software engineer': [
        { company: 'Google', title: 'Senior Software Engineer', type: 'Full-time', skills: ['python', 'kubernetes', 'gcp'] },
        { company: 'Microsoft', title: 'Senior SDE', type: 'Full-time', skills: ['c#', 'azure', 'typescript'] },
        { company: 'Amazon', title: 'SDE-II', type: 'Full-time', skills: ['java', 'aws', 'distributed systems'] },
        { company: 'Flipkart', title: 'SDE-3', type: 'Full-time', skills: ['java', 'react', 'microservices'] },
        { company: 'Razorpay', title: 'Senior Backend Engineer', type: 'Full-time', skills: ['golang', 'kubernetes', 'postgresql'] },
        { company: 'PhonePe', title: 'Senior Engineer', type: 'Full-time', skills: ['java', 'kafka', 'redis'] },
    ],
    'full stack developer': [
        { company: 'Zomato', title: 'Full Stack Developer', type: 'Full-time', skills: ['react', 'node.js', 'mongodb'] },
        { company: 'Swiggy', title: 'SDE (Full Stack)', type: 'Full-time', skills: ['react', 'python', 'postgresql'] },
        { company: 'Paytm', title: 'Full Stack Engineer', type: 'Full-time', skills: ['react', 'java', 'mysql'] },
        { company: 'CRED', title: 'Product Engineer', type: 'Full-time', skills: ['react', 'node.js', 'aws'] },
    ],
    'data scientist': [
        { company: 'Mu Sigma', title: 'Decision Scientist', type: 'Full-time', skills: ['python', 'machine learning', 'sql'] },
        { company: 'Tiger Analytics', title: 'Data Scientist', type: 'Full-time', skills: ['python', 'deep learning', 'nlp'] },
        { company: 'Fractal Analytics', title: 'Senior Data Scientist', type: 'Full-time', skills: ['python', 'machine learning', 'tableau'] },
        { company: 'Analytics Vidhya', title: 'ML Engineer', type: 'Full-time', skills: ['python', 'tensorflow', 'aws'] },
    ],
    'data analyst': [
        { company: 'Deloitte', title: 'Data Analyst', type: 'Full-time', skills: ['sql', 'excel', 'power bi'] },
        { company: 'EY', title: 'Associate Data Analyst', type: 'Full-time', skills: ['sql', 'python', 'tableau'] },
        { company: 'Capgemini', title: 'Business Intelligence Analyst', type: 'Full-time', skills: ['sql', 'power bi', 'python'] },
    ],
    'product manager': [
        { company: 'Atlassian', title: 'Product Manager', type: 'Full-time', skills: ['agile', 'jira', 'sql'] },
        { company: 'Freshworks', title: 'Senior Product Manager', type: 'Full-time', skills: ['agile', 'sql', 'analytics'] },
        { company: 'Zoho', title: 'Product Manager', type: 'Full-time', skills: ['agile', 'scrum', 'sql'] },
    ],
    'devops engineer': [
        { company: 'Nutanix', title: 'DevOps Engineer', type: 'Full-time', skills: ['docker', 'kubernetes', 'terraform'] },
        { company: 'VMware', title: 'Cloud Engineer', type: 'Full-time', skills: ['aws', 'docker', 'ci/cd'] },
        { company: 'Hashedin', title: 'DevOps Lead', type: 'Full-time', skills: ['kubernetes', 'aws', 'jenkins'] },
    ],
    'business analyst': [
        { company: 'KPMG', title: 'Business Analyst', type: 'Full-time', skills: ['excel', 'sql', 'jira'] },
        { company: 'PwC', title: 'Associate Consultant', type: 'Full-time', skills: ['excel', 'power bi', 'sql'] },
        { company: 'Genpact', title: 'Process Analyst', type: 'Full-time', skills: ['excel', 'sql', 'agile'] },
    ],
    'qa engineer': [
        { company: 'Testlio', title: 'QA Engineer', type: 'Full-time', skills: ['selenium', 'java', 'sql'] },
        { company: 'BrowserStack', title: 'SDET', type: 'Full-time', skills: ['javascript', 'cypress', 'api testing'] },
        { company: 'GlobalLogic', title: 'Senior QA', type: 'Full-time', skills: ['automation', 'python', 'jira'] },
    ],
};

// City-specific company presence
const CITY_COMPANIES: Record<string, string[]> = {
    'mumbai': ['TCS', 'Reliance Jio', 'Morgan Stanley', 'JP Morgan', 'Deutsche Bank', 'Accenture', 'Deloitte'],
    'bangalore urban': ['Google', 'Microsoft', 'Amazon', 'Flipkart', 'Infosys', 'Wipro', 'Razorpay', 'PhonePe'],
    'new delhi': ['HCLTech', 'Adobe', 'Samsung R&D', 'OLX', 'Paytm', 'Zomato'],
    'gurugram': ['Google', 'Microsoft', 'Accenture', 'American Express', 'Airtel', 'Genpact', 'KPMG'],
    'hyderabad': ['Amazon', 'Google', 'Microsoft', 'Qualcomm', 'ServiceNow', 'Deloitte', 'Capgemini'],
    'pune': ['TCS', 'Infosys', 'Persistent Systems', 'Cognizant', 'Synechron', 'Wipro'],
    'chennai': ['Zoho', 'Freshworks', 'Cognizant', 'TCS', 'HCLTech', 'Infosys'],
    'kolkata': ['TCS', 'Cognizant', 'Capgemini', 'Deloitte', 'ITC', 'Wipro'],
    'ahmedabad': ['TCS', 'Infosys', 'Adani Digital', 'Cygnet Infotech', 'eClinicalWorks'],
    'gautam buddha nagar': ['HCLTech', 'TCS', 'Infosys', 'Samsung R&D', 'Sapient'],
};

export async function compareMarketWorthAcrossCities(
    resumeId: string,
    userId: string,
    cities: CityInput[]
) {
    if (cities.length > 5) throw new Error('Maximum 5 cities allowed');
    if (cities.length === 0) throw new Error('At least 1 city required');

    // 1. Fetch resume
    const resume = await prisma.resumeData.findFirst({ where: { id: resumeId, userId } });
    if (!resume) throw new Error('Resume not found');
    if (resume.status !== 'COMPLETED') throw new Error('Resume has not been parsed yet');

    const extractedRoles: string[] = resume.extractedRoles
        ? (typeof resume.extractedRoles === 'string' ? JSON.parse(resume.extractedRoles) : resume.extractedRoles) : [];
    const extractedSkills: string[] = resume.extractedSkills
        ? (typeof resume.extractedSkills === 'string' ? JSON.parse(resume.extractedSkills) : resume.extractedSkills) : [];
    const experienceYears: number = resume.experienceYears || 0;

    // 2. Resolve each city to pincode records
    const cityResults: any[] = [];

    for (const city of cities) {
        let locations: any[] = [];

        if (city.pincode) {
            locations = await prisma.pincode.findMany({ where: { pincode: city.pincode }, take: 5 });
        }
        if (locations.length === 0 && city.name) {
            locations = await prisma.pincode.findMany({
                where: {
                    OR: [
                        { locality: { contains: city.name } },
                        { district: { contains: city.name } },
                        { state: { contains: city.name } },
                    ],
                },
                take: 5,
            });
        }

        if (locations.length === 0) {
            cityResults.push({
                input: city,
                found: false,
                cityName: city.name || city.pincode || 'Unknown',
                error: 'City not found in database',
            });
            continue;
        }

        const loc = locations[0];
        const cityName = `${loc.locality}, ${loc.state}`;
        const locationIds = locations.map((l: any) => l.id);

        // 3. Match benchmarks for this city
        const benchmarks: any[] = [];
        for (const role of extractedRoles) {
            const matches = await prisma.salaryBenchmark.findMany({
                where: {
                    roleTitle: { contains: role },
                    locationId: { in: locationIds },
                    experienceMin: { lte: experienceYears },
                    experienceMax: { gte: experienceYears },
                },
                include: { location: true },
            });

            // If no location+experience match, try just location
            if (matches.length === 0) {
                const broader = await prisma.salaryBenchmark.findMany({
                    where: {
                        roleTitle: { contains: role },
                        locationId: { in: locationIds },
                    },
                    include: { location: true },
                });
                benchmarks.push(...broader);
            } else {
                benchmarks.push(...matches);
            }
        }

        // If still no benchmarks for this city, try nearby (same state)
        if (benchmarks.length === 0) {
            for (const role of extractedRoles) {
                const stateLocations = await prisma.pincode.findMany({
                    where: { state: loc.state },
                    select: { id: true },
                });
                const stateLocIds = stateLocations.map((sl: any) => sl.id);
                const stateBenchmarks = await prisma.salaryBenchmark.findMany({
                    where: {
                        roleTitle: { contains: role },
                        locationId: { in: stateLocIds },
                    },
                    include: { location: true },
                    take: 5,
                });
                benchmarks.push(...stateBenchmarks);
            }
        }

        // Calculate salary range
        let salaryRange = { min: 0, median: 0, max: 0 };
        let confidence = 0;

        if (benchmarks.length > 0) {
            salaryRange = {
                min: Math.min(...benchmarks.map((b: any) => b.percentile25)),
                median: Math.round(benchmarks.reduce((s: number, b: any) => s + b.percentile50, 0) / benchmarks.length),
                max: Math.max(...benchmarks.map((b: any) => b.percentile75)),
            };
            confidence = benchmarks.reduce((s: number, b: any) => s + b.confidenceScore, 0) / benchmarks.length;
        }

        // Skill premium
        const highDemandSkills = ['react', 'python', 'aws', 'kubernetes', 'machine learning', 'typescript', 'docker', 'gcp'];
        const matchedHighDemand = extractedSkills.filter((s: string) => highDemandSkills.includes(s.toLowerCase()));
        const premium = Math.min(matchedHighDemand.length * 3, 15);
        const adjustedRange = {
            min: Math.round(salaryRange.min * (1 + premium / 100)),
            median: Math.round(salaryRange.median * (1 + premium / 100)),
            max: Math.round(salaryRange.max * (1 + premium / 100)),
        };

        // Cost of living
        const costIndex = getCostIndex(loc.district, loc.locality, loc.state);
        const costAdjustedMedian = Math.round(adjustedRange.median / costIndex);

        // Generate job recommendations
        const jobs = generateJobRecommendations(extractedRoles, extractedSkills, experienceYears, loc.district, adjustedRange);

        cityResults.push({
            input: city,
            found: true,
            cityName,
            pincode: loc.pincode,
            district: loc.district,
            state: loc.state,
            region: loc.region,
            salaryRange: adjustedRange,
            baseSalaryRange: salaryRange,
            skillPremiumPercent: premium,
            costOfLivingIndex: costIndex,
            costAdjustedMedian,
            netWorthScore: Math.round((costAdjustedMedian / 100000) * 10) / 10, // Lakhs-adjusted
            confidence: confidence >= 0.7 ? 'HIGH' : confidence >= 0.5 ? 'MEDIUM' : 'LOW',
            dataPoints: benchmarks.length,
            jobRecommendations: jobs,
        });
    }

    // 4. Competitive analysis
    const validCities = cityResults.filter((c: any) => c.found && c.salaryRange.median > 0);
    const competitiveAnalysis = generateCompetitiveAnalysis(validCities);

    // Audit log
    await createAuditLog({
        userId,
        action: 'MULTI_CITY_COMPARISON',
        entityType: 'ResumeData',
        entityId: resumeId,
        newValue: { citiesCompared: cities.length, topCity: competitiveAnalysis.bestOverall?.cityName },
    });

    return {
        resumeId,
        profile: { roles: extractedRoles, skills: extractedSkills, experienceYears },
        cities: cityResults,
        competitiveAnalysis,
        dataProvenance: {
            source: 'AmbitionBox/Glassdoor aggregated surveys + cost-of-living indices',
            period: 'Q1 2025',
            note: 'Comparisons use seeded benchmark data. Job recommendations are based on company presence in each city.',
        },
    };
}

function getCostIndex(district: string, locality: string, state: string): number {
    const key1 = district.toLowerCase();
    const key2 = locality.toLowerCase();
    const key3 = state.toLowerCase();
    return CITY_COST_INDEX[key1] || CITY_COST_INDEX[key2] || CITY_COST_INDEX[key3] || 1.0;
}

function generateJobRecommendations(
    roles: string[],
    skills: string[],
    experience: number,
    district: string,
    salaryRange: { min: number; median: number; max: number }
): any[] {
    const jobs: any[] = [];
    const cityCompanies = CITY_COMPANIES[district.toLowerCase()] || [];
    const lowerSkills = skills.map((s: string) => s.toLowerCase());

    for (const role of roles) {
        const templates = JOB_TEMPLATES[role.toLowerCase()] || JOB_TEMPLATES['software engineer'] || [];

        for (const template of templates) {
            // Score by skill overlap and company presence in city
            const skillOverlap = template.skills.filter((s: string) => lowerSkills.includes(s.toLowerCase())).length;
            const inCity = cityCompanies.includes(template.company) ? 2 : 0;
            const score = skillOverlap + inCity;

            // Determine salary range for this position
            const expMultiplier = Math.max(0.8, Math.min(1.3, 0.8 + experience * 0.05));
            const jobSalary = {
                min: Math.round(salaryRange.min * expMultiplier * (0.9 + Math.random() * 0.2)),
                max: Math.round(salaryRange.max * expMultiplier * (0.9 + Math.random() * 0.2)),
            };

            jobs.push({
                title: template.title,
                company: cityCompanies.length > 0 && inCity === 0
                    ? cityCompanies[Math.floor(Math.random() * cityCompanies.length)]
                    : template.company,
                type: template.type,
                matchedSkills: template.skills.filter((s: string) => lowerSkills.includes(s.toLowerCase())),
                requiredSkills: template.skills,
                estimatedSalary: `₹${(jobSalary.min / 100000).toFixed(1)}L - ₹${(jobSalary.max / 100000).toFixed(1)}L`,
                salaryMin: jobSalary.min,
                salaryMax: jobSalary.max,
                matchScore: score,
                role,
                source: 'Estimated based on market data',
            });
        }
    }

    // Sort by match score and return top 3
    jobs.sort((a: any, b: any) => b.matchScore - a.matchScore);
    return jobs.slice(0, 3);
}

function generateCompetitiveAnalysis(cities: any[]): any {
    if (cities.length === 0) {
        return { bestOverall: null, bestSalary: null, bestCostAdjusted: null, ranking: [] };
    }

    // Rank by different criteria
    const bySalary = [...cities].sort((a: any, b: any) => b.salaryRange.median - a.salaryRange.median);
    const byCostAdjusted = [...cities].sort((a: any, b: any) => b.costAdjustedMedian - a.costAdjustedMedian);
    const byJobCount = [...cities].sort((a: any, b: any) => b.jobRecommendations.length - a.jobRecommendations.length);

    // Overall score: 40% salary, 40% cost-adjusted, 20% data confidence
    const maxMedian = Math.max(...cities.map((c: any) => c.salaryRange.median));
    const maxCostAdj = Math.max(...cities.map((c: any) => c.costAdjustedMedian));

    const ranking = cities.map((city: any) => {
        const salaryScore = maxMedian > 0 ? (city.salaryRange.median / maxMedian) * 40 : 0;
        const costAdjScore = maxCostAdj > 0 ? (city.costAdjustedMedian / maxCostAdj) * 40 : 0;
        const confScore = city.confidence === 'HIGH' ? 20 : city.confidence === 'MEDIUM' ? 12 : 5;
        const overallScore = Math.round(salaryScore + costAdjScore + confScore);

        return {
            cityName: city.cityName,
            district: city.district,
            state: city.state,
            overallScore,
            salaryMedian: city.salaryRange.median,
            costAdjustedMedian: city.costAdjustedMedian,
            costOfLiving: city.costOfLivingIndex,
            costOfLivingLabel: city.costOfLivingIndex >= 1.3 ? 'Very High' :
                city.costOfLivingIndex >= 1.1 ? 'High' :
                    city.costOfLivingIndex >= 0.95 ? 'Moderate' : 'Low',
            confidence: city.confidence,
            dataPoints: city.dataPoints,
            topJobMatch: city.jobRecommendations[0]?.title || 'N/A',
            recommendation: '',
        };
    });

    ranking.sort((a: any, b: any) => b.overallScore - a.overallScore);

    // Add recommendations
    if (ranking.length > 0) {
        ranking[0].recommendation = '🏆 Best overall — highest score combining salary, cost of living, and data quality';
    }
    if (ranking.length > 1) {
        ranking[1].recommendation = '🥈 Strong contender — consider if you prefer this region';
    }
    ranking.forEach((r: any, i: number) => {
        if (i >= 2) r.recommendation = 'Worth considering for specific role/company preferences';
    });

    return {
        bestOverall: ranking[0] || null,
        bestSalary: bySalary[0] ? { cityName: bySalary[0].cityName, median: bySalary[0].salaryRange.median } : null,
        bestCostAdjusted: byCostAdjusted[0] ? { cityName: byCostAdjusted[0].cityName, costAdjustedMedian: byCostAdjusted[0].costAdjustedMedian } : null,
        ranking,
    };
}

// ─── Helpers ────────────────────────────────────────────────

function getStateCode(stateName: string): string {
    const stateMap: Record<string, string> = {
        'maharashtra': 'MH',
        'karnataka': 'KA',
        'west bengal': 'WB',
        'tamil nadu': 'TN',
        'andhra pradesh': 'AP',
        'telangana': 'TS',
        'gujarat': 'GJ',
        'kerala': 'KL',
        'madhya pradesh': 'MP',
        'rajasthan': 'RJ',
        'uttar pradesh': 'UP',
        'delhi': 'DL',
    };
    return stateMap[stateName.toLowerCase()] || '';
}


