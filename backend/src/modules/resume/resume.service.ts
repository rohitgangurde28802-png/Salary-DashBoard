import prisma from '../../config/database';
import { createAuditLog } from '../../utils/auditTrail';
import logger from '../../utils/logger';

// Phase 1 stub — basic text extraction from PDF
// Full NLP-based resume parsing deferred to Phase 2

export async function processResume(
    userId: string,
    fileName: string,
    fileBuffer: Buffer,
    ipAddress?: string
): Promise<{ resumeId: string; status: string }> {
    // Create a record in PROCESSING state
    const resume = await prisma.resumeData.create({
        data: {
            userId,
            fileName,
            status: 'PROCESSING',
        },
    });

    // Process asynchronously (in Phase 1, this is synchronous stub)
    try {
        let rawText = '';

        // Basic PDF text extraction
        if (fileName.endsWith('.pdf')) {
            try {
                const pdfParse = require('pdf-parse');
                const pdfData = await pdfParse(fileBuffer);
                rawText = pdfData.text;
            } catch (err) {
                logger.warn('PDF parsing failed, storing as raw upload', { error: err });
                rawText = '[PDF parsing failed — raw file stored]';
            }
        } else if (fileName.endsWith('.txt')) {
            rawText = fileBuffer.toString('utf-8');
        } else {
            rawText = '[Unsupported format — only PDF and TXT supported in MVP]';
        }

        // Basic keyword extraction (Phase 1 stub)
        const extractedRoles = extractRoles(rawText);
        const extractedSkills = extractSkills(rawText);
        const experienceYears = extractExperience(rawText);

        // Update the record
        await prisma.resumeData.update({
            where: { id: resume.id },
            data: {
                rawText,
                extractedRoles: JSON.stringify(extractedRoles),
                extractedSkills: JSON.stringify(extractedSkills),
                experienceYears,
                status: 'COMPLETED',
                parsedAt: new Date(),
            },
        });

        await createAuditLog({
            userId,
            action: 'RESUME_PARSED',
            entityType: 'ResumeData',
            entityId: resume.id,
            newValue: { fileName, rolesFound: (extractedRoles as any[]).length, skillsFound: (extractedSkills as any[]).length },
            ipAddress,
        });

        return { resumeId: resume.id, status: 'COMPLETED' };
    } catch (error) {
        await prisma.resumeData.update({
            where: { id: resume.id },
            data: { status: 'FAILED' },
        });

        logger.error('Resume processing failed', { resumeId: resume.id, error });
        return { resumeId: resume.id, status: 'FAILED' };
    }
}

export async function getResumeById(resumeId: string, userId: string) {
    return prisma.resumeData.findFirst({
        where: { id: resumeId, userId },
    });
}

export async function getUserResumes(userId: string) {
    return prisma.resumeData.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            fileName: true,
            extractedRoles: true,
            extractedSkills: true,
            experienceYears: true,
            status: true,
            parsedAt: true,
            createdAt: true,
        },
    });
}

// ─── Stub Extractors (Phase 1) ──────────────────────────────
// These are basic keyword-match extractors. Phase 2 will use
// structured NLP extractors with better accuracy.

function extractRoles(text: string): string[] {
    const roleKeywords = [
        'software engineer', 'senior software engineer', 'lead engineer',
        'frontend developer', 'backend developer', 'full stack developer',
        'data scientist', 'data analyst', 'data engineer',
        'product manager', 'project manager', 'program manager',
        'devops engineer', 'sre', 'cloud engineer',
        'qa engineer', 'test engineer', 'automation engineer',
        'ui/ux designer', 'ux designer', 'ui designer',
        'business analyst', 'system analyst',
        'architect', 'solution architect', 'technical architect',
        'team lead', 'tech lead', 'engineering manager',
        'director', 'vice president', 'vp engineering',
        'cto', 'ceo', 'cfo', 'hr manager', 'recruiter',
    ];

    const lowerText = text.toLowerCase();
    return roleKeywords.filter((role) => lowerText.includes(role));
}

function extractSkills(text: string): string[] {
    const skillKeywords = [
        'javascript', 'typescript', 'python', 'java', 'c#', 'c++', 'go', 'rust',
        'react', 'angular', 'vue', 'node.js', 'express', 'fastapi', 'django', 'flask',
        'sql', 'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch',
        'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform',
        'git', 'ci/cd', 'jenkins', 'github actions',
        'html', 'css', 'sass', 'tailwind',
        'machine learning', 'deep learning', 'nlp', 'computer vision',
        'agile', 'scrum', 'kanban', 'jira',
        'rest api', 'graphql', 'microservices',
        'excel', 'power bi', 'tableau',
    ];

    const lowerText = text.toLowerCase();
    return skillKeywords.filter((skill) => lowerText.includes(skill));
}

function extractExperience(text: string): number | null {
    // Look for patterns like "X years of experience", "X+ years", "X yrs"
    const patterns = [
        /(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp)/i,
        /experience[:\s]*(\d+)\+?\s*(?:years?|yrs?)/i,
        /total\s*(?:work\s*)?experience[:\s]*(\d+)/i,
    ];

    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
            return parseInt(match[1], 10);
        }
    }

    return null;
}
