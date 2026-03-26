import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { SalaryBenchmark } from '../types';

export default function Benchmarks() {
    const [role, setRole] = useState('Software Engineer');
    const [experience, setExperience] = useState('3');
    const [benchmarks, setBenchmarks] = useState<SalaryBenchmark[]>([]);
    const [loading, setLoading] = useState(false);
    const [confidence, setConfidence] = useState('');

    const roles = ['Software Engineer', 'Senior Software Engineer', 'Data Scientist', 'Product Manager', 'DevOps Engineer', 'Business Analyst', 'HR Manager', 'QA Engineer'];

    const search = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/salary/benchmarks', { params: { role, experience } });
            setBenchmarks(data.benchmarks);
            setConfidence(data.confidence);
        } catch {
            setBenchmarks([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { search(); }, []);

    const formatINR = (n: number) =>
        new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <h1>📊 Salary Benchmarks</h1>
                <p>Compare salaries by role, experience, and location across India</p>
            </div>

            {/* Filters */}
            <div className="glass-card" style={{ marginBottom: 'var(--space-xl)' }}>
                <div className="grid-3" style={{ alignItems: 'end' }}>
                    <div className="form-group">
                        <label className="form-label">Role</label>
                        <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)} id="benchmark-role">
                            {roles.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Experience (years)</label>
                        <input className="form-input" type="number" value={experience} onChange={(e) => setExperience(e.target.value)} min={0} max={30} id="benchmark-exp" />
                    </div>
                    <button className="btn btn-primary" onClick={search} disabled={loading} id="benchmark-search">
                        {loading ? 'Searching...' : 'Search Benchmarks'}
                    </button>
                </div>
            </div>

            {/* Results */}
            {benchmarks.length > 0 ? (
                <div className="glass-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)' }}>
                        <h3>{benchmarks.length} results found</h3>
                        <span className={`badge badge-${confidence === 'HIGH' ? 'high' : confidence === 'MEDIUM' ? 'medium' : 'low'}`}>
                            <span className={`confidence-dot ${confidence.toLowerCase()}`}></span>
                            {confidence} Confidence
                        </span>
                    </div>

                    <table className="slab-table">
                        <thead>
                            <tr>
                                <th>Role</th>
                                <th>Experience</th>
                                <th>Location</th>
                                <th>25th %ile</th>
                                <th>Median</th>
                                <th>75th %ile</th>
                                <th>Source</th>
                            </tr>
                        </thead>
                        <tbody>
                            {benchmarks.map((b) => (
                                <tr key={b.id}>
                                    <td style={{ fontWeight: 600 }}>{b.roleTitle}</td>
                                    <td>{b.experienceMin}-{b.experienceMax} yrs</td>
                                    <td>{b.location?.locality || '—'}, {b.location?.state || ''}</td>
                                    <td>{formatINR(b.percentile25)}</td>
                                    <td style={{ color: 'var(--color-primary-light)', fontWeight: 600 }}>{formatINR(b.percentile50)}</td>
                                    <td>{formatINR(b.percentile75)}</td>
                                    <td>
                                        <span className={`badge badge-${b.confidenceScore >= 0.7 ? 'high' : 'medium'}`}>
                                            {Math.round(b.confidenceScore * 100)}%
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div style={{ marginTop: 'var(--space-lg)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        ℹ️ Benchmarks are aggregated from publicly available salary surveys. They may not reflect exact market rates. Confidence scores indicate data reliability.
                    </div>
                </div>
            ) : !loading ? (
                <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
                    <h3>No benchmarks found</h3>
                    <p style={{ color: 'var(--text-muted)' }}>Try adjusting the role or experience filters</p>
                </div>
            ) : null}
        </div>
    );
}
