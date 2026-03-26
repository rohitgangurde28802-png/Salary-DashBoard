import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import * as resumeService from './resume.service';

export async function uploadResume(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
        if (!req.userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }

        if (!req.file) {
            res.status(400).json({ error: 'No file uploaded' });
            return;
        }

        const result = await resumeService.processResume(
            req.userId,
            req.file.originalname,
            req.file.buffer,
            req.ip
        );

        res.status(201).json(result);
    } catch (error) {
        next(error);
    }
}

export async function getResume(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
        if (!req.userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }

        const resume = await resumeService.getResumeById(req.params.id, req.userId);
        if (!resume) {
            res.status(404).json({ error: 'Resume not found' });
            return;
        }

        res.json(resume);
    } catch (error) {
        next(error);
    }
}

export async function listResumes(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
        if (!req.userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }

        const resumes = await resumeService.getUserResumes(req.userId);
        res.json({ resumes });
    } catch (error) {
        next(error);
    }
}
