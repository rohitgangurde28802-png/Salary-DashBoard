import { Router } from 'express';
import * as salaryController from './salary.controller';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validator';
import { salaryCalculateSchema } from './salary.schema';

const router = Router();

// Calculate salary breakdown (requires auth to persist, but also works without for anonymous calc)
router.post('/calculate', authenticate, validate(salaryCalculateSchema), salaryController.calculateSalary);

// Get salary benchmarks (public endpoint)
router.get('/benchmarks', salaryController.getBenchmarks);

// Get user's salary calculation history
router.get('/history', authenticate, salaryController.getSalaryHistory);

// Calculate market worth from parsed resume
router.get('/market-worth/:resumeId', authenticate, salaryController.getMarketWorth);

// Compare market worth across multiple cities
router.post('/market-worth-compare', authenticate, salaryController.compareMarketWorthCities);

export default router;

