import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import * as salaryService from './salary.service';

export async function calculateSalary(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
        const result = await salaryService.calculateSalaryBreakdown(req.body, req.userId, req.ip);
        res.json(result);
    } catch (error) {
        next(error);
    }
}

export async function getBenchmarks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const { role, pincode, experience, limit } = req.query;
        const result = await salaryService.getSalaryBenchmarks({
            role: role as string,
            pincode: pincode as string,
            experience: experience ? parseInt(experience as string) : undefined,
            limit: limit ? parseInt(limit as string) : undefined,
        });
        res.json(result);
    } catch (error) {
        next(error);
    }
}

export async function getSalaryHistory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
        if (!req.userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }
        const history = await salaryService.getUserSalaryHistory(req.userId);
        res.json({ analyses: history });
    } catch (error) {
        next(error);
    }
}

export async function getMarketWorth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
        if (!req.userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }
        const { resumeId } = req.params;
        const result = await salaryService.calculateMarketWorth(resumeId, req.userId);
        res.json(result);
    } catch (error) {
        next(error);
    }
}

export async function compareMarketWorthCities(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
        if (!req.userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }
        const { resumeId, cities } = req.body;
        if (!resumeId || !cities || !Array.isArray(cities)) {
            res.status(400).json({ error: 'resumeId and cities[] are required' });
            return;
        }
        const result = await salaryService.compareMarketWorthAcrossCities(resumeId, req.userId, cities);
        res.json(result);
    } catch (error) {
        next(error);
    }
}


