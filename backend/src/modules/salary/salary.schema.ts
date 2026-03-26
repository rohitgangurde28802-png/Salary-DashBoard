import { z } from 'zod';

export const salaryCalculateSchema = z.object({
    body: z.object({
        grossSalary: z.number().positive('Gross salary must be positive'),
        basicPercent: z.number().min(0).max(100).default(40),
        hraPercent: z.number().min(0).max(100).default(20),
        daPercent: z.number().min(0).max(100).default(10),
        specialAllowances: z.number().min(0).optional(),
        pfPercent: z.number().min(0).max(100).default(12),
        pincode: z.string().optional(),
        regime: z.enum(['OLD', 'NEW']).default('NEW'),
        fyYear: z.string().default('2025-26'),
        additionalDeductions: z.number().min(0).optional().default(0), // 80C etc for old regime
    }),
});

export const benchmarkQuerySchema = z.object({
    query: z.object({
        role: z.string().optional(),
        pincode: z.string().optional(),
        experience: z.string().optional(), // will parse to number
        limit: z.string().optional(),
    }),
});

export type SalaryCalculateInput = z.infer<typeof salaryCalculateSchema>['body'];
