import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { ResumeData } from '../types';

export default function ResumeParser() {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [resumes, setResumes] = useState<ResumeData[]>([]);
    const [selectedResume, setSelectedResume] = useState<any>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchResumes();
    }, []);

    const fetchResumes = async () => {
        try {
            const { data } = await api.get('/resume/');
            setResumes(data.resumes);
        } catch {
            // Silently handle
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);
        setError('');
        try {
            const formData = new FormData();
            formData.append('file', file);
            const { data } = await api.post('/resume/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            // Fetch the full resume data
            const { data: resumeData } = await api.get(`/resume/${data.resumeId}`);
            setSelectedResume(resumeData);
            setFile(null);
            fetchResumes();
        } catch (err: any) {
            setError(err.response?.data?.error || 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const viewResume = async (id: string) => {
        try {
            const { data } = await api.get(`/resume/${id}`);
            setSelectedResume(data);
        } catch {
            setError('Failed to load resume');
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <h1>📄 Resume Parser</h1>
                <p>Upload a resume to extract roles, skills, and experience. Supports PDF and TXT.</p>
            </div>

            <div className="grid-2">
                {/* Upload Panel */}
                <div>
                    <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                        <h3 style={{ marginBottom: 'var(--space-lg)' }}>Upload Resume</h3>

                        <div
                            style={{
                                border: '2px dashed var(--border-color)',
                                borderRadius: 'var(--radius-lg)',
                                padding: 'var(--space-2xl)',
                                textAlign: 'center',
                                marginBottom: 'var(--space-lg)',
                                cursor: 'pointer',
                                transition: 'border-color var(--transition-fast)',
                            }}
                            onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--color-primary)'; }}
                            onDragLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; }}
                            onDrop={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--border-color)'; const f = e.dataTransfer.files[0]; if (f) setFile(f); }}
                            onClick={() => document.getElementById('file-input')?.click()}
                        >
                            <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-sm)' }}>📎</div>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                {file ? file.name : 'Drag & drop or click to select'}
                            </p>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px' }}>
                                PDF or TXT, max 5MB
                            </p>
                            <input
                                id="file-input"
                                type="file"
                                accept=".pdf,.txt"
                                style={{ display: 'none' }}
                                onChange={(e) => { if (e.target.files?.[0]) setFile(e.target.files[0]); }}
                            />
                        </div>

                        {error && <div className="alert alert-error">{error}</div>}

                        <button
                            className="btn btn-primary"
                            onClick={handleUpload}
                            disabled={!file || uploading}
                            style={{ width: '100%' }}
                            id="upload-resume-btn"
                        >
                            {uploading ? 'Parsing...' : 'Upload & Parse'}
                        </button>

                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 'var(--space-md)', textAlign: 'center' }}>
                            🔒 Your resume is processed securely and stored with your consent. Phase 1 uses keyword-based extraction.
                        </p>
                    </div>

                    {/* Previous Uploads */}
                    {resumes.length > 0 && (
                        <div className="glass-card">
                            <h4 style={{ marginBottom: 'var(--space-md)' }}>Previous Uploads</h4>
                            {resumes.map((r) => (
                                <div
                                    key={r.id}
                                    className="glass-card-sm"
                                    style={{ marginBottom: 'var(--space-sm)', cursor: 'pointer', padding: '0.6rem 1rem' }}
                                    onClick={() => viewResume(r.id)}
                                >
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{r.fileName}</div>
                                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', gap: 'var(--space-md)' }}>
                                        <span>{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                                        <span className={`badge badge-${r.status === 'COMPLETED' ? 'high' : r.status === 'FAILED' ? 'low' : 'medium'}`}>
                                            {r.status}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Result Panel */}
                <div>
                    {selectedResume ? (
                        <div className="glass-card animate-fade-in">
                            <h3 style={{ marginBottom: 'var(--space-lg)' }}>Parsed Results</h3>

                            <div style={{ marginBottom: 'var(--space-lg)' }}>
                                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 'var(--space-sm)' }}>
                                    EXPERIENCE
                                </h4>
                                <div className="stat-value" style={{ fontSize: '1.5rem' }}>
                                    {selectedResume.experienceYears != null ? `${selectedResume.experienceYears} years` : 'Not detected'}
                                </div>
                            </div>

                            <div style={{ marginBottom: 'var(--space-lg)' }}>
                                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 'var(--space-sm)' }}>
                                    ROLES DETECTED
                                </h4>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
                                    {(selectedResume.extractedRoles || []).length > 0
                                        ? selectedResume.extractedRoles.map((r: string, i: number) => (
                                            <span key={i} className="badge badge-high" style={{ textTransform: 'capitalize' }}>{r}</span>
                                        ))
                                        : <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No roles detected</span>
                                    }
                                </div>
                            </div>

                            <div>
                                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 'var(--space-sm)' }}>
                                    SKILLS DETECTED
                                </h4>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
                                    {(selectedResume.extractedSkills || []).length > 0
                                        ? selectedResume.extractedSkills.map((s: string, i: number) => (
                                            <span key={i} className="badge badge-medium" style={{ textTransform: 'capitalize' }}>{s}</span>
                                        ))
                                        : <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No skills detected</span>
                                    }
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
                            <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>📄</div>
                            <h3 style={{ marginBottom: 'var(--space-sm)' }}>Upload a resume</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                We'll extract roles, skills, and years of experience using keyword analysis.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
