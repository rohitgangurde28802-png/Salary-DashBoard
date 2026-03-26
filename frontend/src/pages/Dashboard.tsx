import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Dashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState({ analyses: 0, resumes: 0 });
    const [recentAnalyses, setRecentAnalyses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [historyRes, resumeRes] = await Promise.allSettled([
                    api.get('/salary/history'),
                    api.get('/resume/'),
                ]);

                const analyses = historyRes.status === 'fulfilled' ? historyRes.value.data.analyses : [];
                const resumes = resumeRes.status === 'fulfilled' ? resumeRes.value.data.resumes : [];

                setStats({ analyses: analyses.length, resumes: resumes.length });
                setRecentAnalyses(analyses.slice(0, 5));
            } catch {
                // Silently handle errors for dashboard
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const formatINR = (amount: number) =>
        new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
                <p>Here's an overview of your salary analysis activity</p>
            </div>

            {/* Stats Grid */}
            <div className="grid-4" style={{ marginBottom: 'var(--space-2xl)' }}>
                <div className="stat-card">
                    <div className="stat-value">{loading ? '—' : stats.analyses}</div>
                    <div className="stat-label">Salary Analyses</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{loading ? '—' : stats.resumes}</div>
                    <div className="stat-label">Resumes Parsed</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">FY 2025-26</div>
                    <div className="stat-label">Tax Year</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ fontSize: '1.2rem' }}>
                        <span className="confidence-dot high"></span> Active
                    </div>
                    <div className="stat-label">Data Status</div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="grid-3" style={{ marginBottom: 'var(--space-2xl)' }}>
                <a href="/calculator" className="glass-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                    <h3 style={{ marginBottom: 'var(--space-sm)' }}>🧮 Calculate Salary</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        Full gross-to-net breakdown with Old/New regime tax comparison
                    </p>
                </a>
                <a href="/benchmarks" className="glass-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                    <h3 style={{ marginBottom: 'var(--space-sm)' }}>📊 View Benchmarks</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        Compare salaries by role, experience, and location across India
                    </p>
                </a>
                <a href="/resume" className="glass-card" style={{ textDecoration: 'none', cursor: 'pointer' }}>
                    <h3 style={{ marginBottom: 'var(--space-sm)' }}>📄 Parse Resume</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        Upload a resume to extract roles, skills, and experience
                    </p>
                </a>
            </div>

            {/* Recent Analyses */}
            <div className="glass-card">
                <h3 style={{ marginBottom: 'var(--space-lg)' }}>Recent Analyses</h3>
                {loading ? (
                    <div className="loading-shimmer" style={{ height: 120, borderRadius: 'var(--radius-md)' }} />
                ) : recentAnalyses.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 'var(--space-xl)' }}>
                        No analyses yet. <a href="/calculator">Calculate your first salary breakdown →</a>
                    </p>
                ) : (
                    <table className="slab-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Gross Salary</th>
                                <th>Net Salary</th>
                                <th>Tax</th>
                                <th>Regime</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentAnalyses.map((a) => (
                                <tr key={a.id}>
                                    <td>{new Date(a.createdAt).toLocaleDateString('en-IN')}</td>
                                    <td>{formatINR(a.grossSalary)}</td>
                                    <td style={{ color: 'var(--color-success)' }}>{formatINR(a.netSalary)}</td>
                                    <td style={{ color: 'var(--color-warning)' }}>{formatINR(a.incomeTax)}</td>
                                    <td><span className={`badge badge-${a.regime === 'NEW' ? 'high' : 'medium'}`}>{a.regime}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Data Provenance Footer */}
            <div style={{ marginTop: 'var(--space-2xl)', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    <span className="confidence-dot high"></span>
                    Tax data: Income Tax Dept FY 2025-26 (HIGH confidence) •
                    Salary benchmarks: Aggregated surveys Q1 2025 (MEDIUM confidence)
                </p>
            </div>
        </div>
    );
}
