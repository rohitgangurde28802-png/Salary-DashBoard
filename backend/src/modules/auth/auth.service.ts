import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/database';
import { env } from '../../config/env';
import { createError } from '../../middleware/errorHandler';
import { createAuditLog } from '../../utils/auditTrail';
import { RegisterInput, LoginInput } from './auth.schema';

function generateAccessToken(userId: string, role: string): string {
    return jwt.sign({ userId, role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

function generateRefreshToken(userId: string, role: string): string {
    return jwt.sign({ userId, role }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN });
}

export async function registerUser(data: RegisterInput, ipAddress?: string) {
    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
        throw createError('Email already registered', 409);
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 12);

    // Create user
    const user = await prisma.user.create({
        data: {
            email: data.email,
            passwordHash,
            name: data.name,
            role: data.role || 'EMPLOYEE',
        },
        select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id, user.role);

    // Store refresh token
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    await prisma.refreshToken.create({
        data: { token: refreshToken, userId: user.id, expiresAt },
    });

    // Audit log
    await createAuditLog({
        userId: user.id,
        action: 'USER_REGISTERED',
        entityType: 'User',
        entityId: user.id,
        ipAddress,
    });

    return { user, accessToken, refreshToken };
}

export async function loginUser(data: LoginInput, ipAddress?: string) {
    // Find user
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) {
        throw createError('Invalid credentials', 401);
    }

    // Verify password
    const isValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isValid) {
        throw createError('Invalid credentials', 401);
    }

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id, user.role);

    // Store refresh token
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await prisma.refreshToken.create({
        data: { token: refreshToken, userId: user.id, expiresAt },
    });

    // Audit log
    await createAuditLog({
        userId: user.id,
        action: 'USER_LOGIN',
        entityType: 'User',
        entityId: user.id,
        ipAddress,
    });

    const { passwordHash: _, ...safeUser } = user;
    return { user: safeUser, accessToken, refreshToken };
}

export async function refreshAccessToken(refreshToken: string) {
    // Verify refresh token
    let decoded: any;
    try {
        decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
    } catch {
        throw createError('Invalid refresh token', 401);
    }

    // Check if token exists in DB
    const storedToken = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!storedToken || storedToken.expiresAt < new Date()) {
        throw createError('Refresh token expired or revoked', 401);
    }

    // Generate new access token
    const accessToken = generateAccessToken(decoded.userId, decoded.role);
    return { accessToken };
}

export async function logoutUser(refreshToken: string, userId?: string) {
    // Delete the refresh token
    await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });

    if (userId) {
        await createAuditLog({ userId, action: 'USER_LOGOUT', entityType: 'User', entityId: userId });
    }

    return { success: true };
}
