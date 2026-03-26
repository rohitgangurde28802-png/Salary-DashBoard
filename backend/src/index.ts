import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import logger from './utils/logger';

// Route imports
import authRoutes from './modules/auth/auth.routes';
import salaryRoutes from './modules/salary/salary.routes';
import locationRoutes from './modules/location/location.routes';
import resumeRoutes from './modules/resume/resume.routes';
import reportsRoutes from './modules/reports/reports.routes';

const app = express();

// ─── Global Middleware ──────────────────────────────────────
app.use(helmet());
app.use(cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan('dev'));

// ─── Health Check ───────────────────────────────────────────
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'healthy',
        service: 'Salary View API',
        version: '1.0.0',
        environment: env.NODE_ENV,
        timestamp: new Date().toISOString(),
    });
});

// ─── API Routes ─────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/salary', salaryRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/reports', reportsRoutes);

// ─── 404 Handler ────────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// ─── Error Handler ──────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ───────────────────────────────────────────
app.listen(env.PORT, () => {
    logger.info('═══════════════════════════════════════');
    logger.info(`  Salary View API Server`);
    logger.info(`  Port: ${env.PORT}`);
    logger.info(`  Environment: ${env.NODE_ENV}`);
    logger.info(`  CORS Origin: ${env.CORS_ORIGIN}`);
    logger.info('═══════════════════════════════════════');
});

export default app;
