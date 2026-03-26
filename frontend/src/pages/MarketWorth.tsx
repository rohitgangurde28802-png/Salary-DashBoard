import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface CityEntry { pincode: string; name: string; }

export default function MarketWorth() {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [resumes, setResumes] = useState<any[]>([]);
    const [error, setError] = useState('');
    const [selectedResumeId, setSelectedResumeId] = useState('');

    // Multi-city
    const [cities, setCities] = useState<CityEntry[]>([{ pincode: '', name: '' }]);
    const [step, setStep] = useState<'resume' | 'cities' | 'results'>('resume');

    useEffect(() => { fetchResumes(); }, []);

    const fetchResumes = async () => {
        try {
            const { data } = await api.get('/resume/');
            setResumes(data.resumes?.filter((r: any) => r.status === 'COMPLETED') || []);
        } catch { /* ignore */ }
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
            setSelectedResumeId(data.resumeId);
            setFile(null);
            fetchResumes();
            setStep('cities');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const selectResume = (id: string) => {
        setSelectedResumeId(id);
        setStep('cities');
    };

    const addCity = () => {
        if (cities.length < 5) setCities([...cities, { pincode: '', name: '' }]);
    };

    const removeCity = (i: number) => {
        setCities(cities.filter((_, idx) => idx !== i));
    };

    const updateCity = (i: number, field: 'pincode' | 'name', val: string) => {
        const updated = [...cities];
        updated[i][field] = val;
        setCities(updated);
    };

    const runComparison = async () => {
        const validCities = cities.filter(c => c.pincode || c.name);
        if (validCities.length === 0) { setError('Add at least one city'); return; }

        setAnalyzing(true);
        setError('');
        try {
            const { data } = await api.post('/salary/market-worth-compare', {
                resumeId: selectedResumeId,
                cities: validCities,
            });
            setResult(data);
            setStep('results');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Comparison failed');
        } finally {
            setAnalyzing(false);
        }
    };

    const formatINR = (n: number) =>
        new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
    const formatL = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

    const resetAll = () => {
        setResult(null);
        setCities([{ pincode: '', name: '' }]);
        setSelectedResumeId('');
        setStep('resume');
        setError('');
    };

    // ─── STEP 1: Resume Selection ─────────────────────────
    if (step === 'resume') {
        return (
            <div className="animate-fade-in">
                <div className="page-header">
                    <h1>🎯 Market Worth</h1>
                    <p>Compare your salary across up to 5 cities with competitive analysis & job recommendations</p>
                </div>
                <div className="grid-2">
                    <div>
                        <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                            <h3 style={{ marginBottom: 'var(--space-lg)' }}>Step 1: Choose Your Resume</h3>
                            <div
                                style={{ border: '2px dashed var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-2xl)', textAlign: 'center', cursor: 'pointer', marginBottom: 'var(--space-lg)', transition: 'border-color 0.2s' }}
                                onDragOver={e => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--color-primary)'; }}
                                onDragLeave={e => { e.currentTarget.style.borderColor = 'var(--border-color)'; }}
                                onDrop={e => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--border-color)'; if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}
                                onClick={() => document.getElementById('mw-file')?.click()}
                            >
                                <div style={{ fontSize: '2.5rem' }}>📄</div>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{file ? file.name : 'Drop resume here or click to browse'}</p>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: 4 }}>PDF or TXT supported</p>
                                <input id="mw-file" type="file" accept=".pdf,.txt" style={{ display: 'none' }} onChange={e => { if (e.target.files?.[0]) setFile(e.target.files[0]); }} />
                            </div>
                            {error && <div className="alert alert-error" style={{ marginBottom: 'var(--space-md)' }}>{error}</div>}
                            <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleUpload} disabled={!file || uploading}>
                                {uploading ? '📤 Uploading...' : '📤 Upload & Continue'}
                            </button>
                        </div>
                        {resumes.length > 0 && (
                            <div className="glass-card">
                                <h4 style={{ marginBottom: 'var(--space-md)' }}>Or pick a previously parsed resume</h4>
                                {resumes.map(r => (
                                    <div key={r.id} className="glass-card-sm" style={{ marginBottom: 'var(--space-sm)', cursor: 'pointer', padding: '0.6rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={() => selectResume(r.id)}>
                                        <div>
                                            <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{r.fileName}</div>
                                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{new Date(r.createdAt).toLocaleDateString('en-IN')}</div>
                                        </div>
                                        <button className="btn btn-secondary btn-sm">Select →</button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
                        <div style={{ fontSize: '4rem', marginBottom: 'var(--space-md)' }}>🎯</div>
                        <h3>How It Works</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)', marginTop: 'var(--space-xl)', textAlign: 'left' }}>
                            {[
                                { icon: '📄', title: 'Upload Resume', desc: 'We extract your roles, skills & experience' },
                                { icon: '🏙️', title: 'Pick Up To 5 Cities', desc: 'Search by pincode, city name, or state' },
                                { icon: '📊', title: 'Get Comparison', desc: 'Salary ranges, cost-of-living, competitive ranking' },
                                { icon: '💼', title: 'Job Recommendations', desc: 'Top 3 matching jobs per city from real companies' },
                            ].map((s, i) => (
                                <div key={i} style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'flex-start' }}>
                                    <div style={{ fontSize: '1.5rem', minWidth: 40, textAlign: 'center' }}>{s.icon}</div>
                                    <div><div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{s.title}</div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.desc}</div></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ─── STEP 2: City Selection ───────────────────────────
    if (step === 'cities') {
        return (
            <div className="animate-fade-in">
                <div className="page-header">
                    <h1>🏙️ Select Cities to Compare</h1>
                    <p>Add up to 5 cities by pincode or name — we'll compare your market worth across them</p>
                </div>
                <div className="grid-2">
                    <div className="glass-card">
                        <h3 style={{ marginBottom: 'var(--space-lg)' }}>Step 2: Add Cities (max 5)</h3>
                        {cities.map((city, i) => (
                            <div key={i} style={{ display: 'flex', gap: 'var(--space-sm)', marginBottom: 'var(--space-md)', alignItems: 'center' }}>
                                <span style={{ color: 'var(--color-primary-light)', fontWeight: 700, fontSize: '0.85rem', minWidth: 20 }}>{i + 1}.</span>
                                <input className="form-input" placeholder="Pincode (e.g. 400001)" value={city.pincode} onChange={e => updateCity(i, 'pincode', e.target.value)} style={{ flex: 1 }} />
                                <input className="form-input" placeholder="City name (e.g. Mumbai)" value={city.name} onChange={e => updateCity(i, 'name', e.target.value)} style={{ flex: 1.5 }} />
                                {cities.length > 1 && (
                                    <button onClick={() => removeCity(i)} style={{ background: 'none', border: 'none', color: 'var(--color-error)', cursor: 'pointer', fontSize: '1.2rem', padding: '4px 8px' }}>✕</button>
                                )}
                            </div>
                        ))}
                        {cities.length < 5 && (
                            <button className="btn btn-secondary" onClick={addCity} style={{ marginBottom: 'var(--space-lg)' }}>+ Add Another City</button>
                        )}
                        {error && <div className="alert alert-error" style={{ marginBottom: 'var(--space-md)' }}>{error}</div>}
                        <div style={{ display: 'flex', gap: 'var(--space-md)' }}>
                            <button className="btn btn-secondary" onClick={() => setStep('resume')}>← Back</button>
                            <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={runComparison} disabled={analyzing}>
                                {analyzing ? '🔍 Analyzing across cities...' : '🎯 Compare Market Worth'}
                            </button>
                        </div>
                    </div>
                    <div className="glass-card" style={{ padding: 'var(--space-lg)' }}>
                        <h4 style={{ marginBottom: 'var(--space-md)' }}>💡 Suggested Cities</h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 'var(--space-md)' }}>Click to quick-add popular tech hubs:</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
                            {[
                                { name: 'Bangalore', pincode: '560001' },
                                { name: 'Mumbai', pincode: '400001' },
                                { name: 'Hyderabad', pincode: '500001' },
                                { name: 'Pune', pincode: '411001' },
                                { name: 'Delhi', pincode: '110001' },
                                { name: 'Gurugram', pincode: '122001' },
                                { name: 'Chennai', pincode: '600001' },
                                { name: 'Noida', pincode: '201301' },
                                { name: 'Kolkata', pincode: '700001' },
                                { name: 'Ahmedabad', pincode: '380001' },
                            ].map(s => (
                                <button key={s.pincode} className="badge badge-medium" style={{ cursor: 'pointer', padding: '6px 12px', fontSize: '0.8rem' }}
                                    onClick={() => {
                                        if (cities.length < 5) {
                                            const existing = cities.find(c => c.pincode === s.pincode);
                                            if (!existing) {
                                                const empty = cities.findIndex(c => !c.pincode && !c.name);
                                                if (empty >= 0) { updateCity(empty, 'pincode', s.pincode); updateCity(empty, 'name', s.name); }
                                                else setCities([...cities, { pincode: s.pincode, name: s.name }]);
                                            }
                                        }
                                    }}
                                >📍 {s.name}</button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ─── STEP 3: Results ──────────────────────────────────
    if (!result) return null;
    const validCities = result.cities.filter((c: any) => c.found && c.salaryRange?.median > 0);
    const analysis = result.competitiveAnalysis;

    return (
        <div className="animate-fade-in">
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>📊 Market Worth Comparison</h1>
                    <p>{result.profile.experienceYears} yrs experience • {result.profile.roles.length} role(s) detected • {result.cities.length} cities compared</p>
                </div>
                <button className="btn btn-secondary" onClick={resetAll}>🔄 New Comparison</button>
            </div>

            {/* ─── Winner Banner ─── */}
            {analysis.bestOverall && (
                <div className="stat-card" style={{ marginBottom: 'var(--space-lg)', textAlign: 'center', background: 'linear-gradient(135deg, rgba(102,126,234,0.15), rgba(240,147,251,0.15))' }}>
                    <div style={{ fontSize: '0.8rem', letterSpacing: 2, color: 'var(--text-muted)', marginBottom: 4 }}>🏆 BEST CITY FOR YOU</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)' }}>{analysis.bestOverall.cityName}</div>
                    <div style={{ fontSize: '1rem', color: 'var(--color-success)', fontWeight: 600, marginTop: 4 }}>
                        Score: {analysis.bestOverall.overallScore}/100 • Median: {formatINR(analysis.bestOverall.salaryMedian)} • Cost-Adjusted: {formatINR(analysis.bestOverall.costAdjustedMedian)}
                    </div>
                </div>
            )}

            {/* ─── Competitive Analysis Table ─── */}
            {analysis.ranking.length > 0 && (
                <div className="glass-card" style={{ marginBottom: 'var(--space-lg)', overflowX: 'auto' }}>
                    <h3 style={{ marginBottom: 'var(--space-md)' }}>🏅 Competitive Ranking</h3>
                    <table className="slab-table">
                        <thead>
                            <tr>
                                <th>Rank</th>
                                <th>City</th>
                                <th>Score</th>
                                <th>Median Salary</th>
                                <th>Cost Adjusted</th>
                                <th>Cost of Living</th>
                                <th>Data Points</th>
                                <th>Recommendation</th>
                            </tr>
                        </thead>
                        <tbody>
                            {analysis.ranking.map((r: any, i: number) => (
                                <tr key={i}>
                                    <td style={{ fontWeight: 700, fontSize: '1.1rem' }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</td>
                                    <td style={{ fontWeight: 600 }}>{r.cityName}</td>
                                    <td><span style={{ color: 'var(--color-primary-light)', fontWeight: 700, fontSize: '1.1rem' }}>{r.overallScore}</span>/100</td>
                                    <td style={{ color: 'var(--color-success)', fontWeight: 600 }}>{formatINR(r.salaryMedian)}</td>
                                    <td>{formatINR(r.costAdjustedMedian)}</td>
                                    <td><span className={`badge badge-${r.costOfLivingLabel === 'Low' ? 'high' : r.costOfLivingLabel === 'Moderate' ? 'medium' : 'low'}`}>{r.costOfLivingLabel}</span></td>
                                    <td>{r.dataPoints}</td>
                                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.recommendation}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ─── Salary Comparison Chart ─── */}
            {validCities.length > 0 && (
                <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                    <h3 style={{ marginBottom: 'var(--space-md)' }}>📈 Salary Comparison</h3>
                    <ResponsiveContainer width="100%" height={Math.max(200, validCities.length * 70)}>
                        <BarChart data={validCities.map((c: any) => ({
                            city: c.cityName.split(',')[0],
                            '25th %ile': c.salaryRange.min,
                            'Median': c.salaryRange.median,
                            '75th %ile': c.salaryRange.max,
                        }))} layout="vertical">
                            <XAxis type="number" tick={{ fill: '#999', fontSize: 11 }} tickFormatter={v => formatL(v)} />
                            <YAxis type="category" dataKey="city" tick={{ fill: '#ccc', fontSize: 12 }} width={100} />
                            <Tooltip formatter={(v: number) => formatINR(v)} contentStyle={{ background: '#1e1e2e', border: '1px solid #444', borderRadius: 8, color: '#fff' }} />
                            <Legend />
                            <Bar dataKey="25th %ile" fill="#ecc94b" radius={[0, 4, 4, 0]} />
                            <Bar dataKey="Median" fill="#48bb78" radius={[0, 4, 4, 0]} />
                            <Bar dataKey="75th %ile" fill="#667eea" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* ─── Per-City Cards with Jobs ─── */}
            <h3 style={{ marginBottom: 'var(--space-md)' }}>🏙️ City-wise Details & Job Recommendations</h3>
            {result.cities.map((city: any, idx: number) => {
                if (!city.found) {
                    return (
                        <div key={idx} className="glass-card" style={{ marginBottom: 'var(--space-lg)', opacity: 0.6 }}>
                            <h4>❌ {city.cityName}</h4>
                            <p style={{ color: 'var(--text-muted)' }}>{city.error}</p>
                        </div>
                    );
                }

                return (
                    <div key={idx} className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-md)' }}>
                            <div>
                                <h3 style={{ marginBottom: 4 }}>
                                    {analysis.ranking?.[0]?.cityName === city.cityName ? '🏆 ' : ''}{city.cityName}
                                </h3>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>📍 {city.pincode} • {city.region} India • Cost Index: {city.costOfLivingIndex}x</span>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-success)' }}>{formatINR(city.salaryRange.median)}</div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Median CTC</div>
                            </div>
                        </div>

                        {/* Salary Range */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-md)', padding: '0.6rem 1rem', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>MIN</div>
                                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#ecc94b' }}>{formatL(city.salaryRange.min)}</div>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>MEDIAN</div>
                                <div style={{ fontWeight: 700, fontSize: '1rem', color: '#48bb78' }}>{formatL(city.salaryRange.median)}</div>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>MAX</div>
                                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#667eea' }}>{formatL(city.salaryRange.max)}</div>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>COST ADJ.</div>
                                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-primary-light)' }}>{formatL(city.costAdjustedMedian)}</div>
                            </div>
                        </div>

                        {/* Top 3 Jobs */}
                        {city.jobRecommendations?.length > 0 && (
                            <div>
                                <h4 style={{ fontSize: '0.9rem', marginBottom: 'var(--space-sm)', color: 'var(--text-muted)' }}>💼 Top 3 Jobs in {city.cityName.split(',')[0]}</h4>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--space-sm)' }}>
                                    {city.jobRecommendations.map((job: any, ji: number) => (
                                        <div key={ji} className="glass-card-sm" style={{ padding: '0.8rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                <div>
                                                    <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 2 }}>{job.title}</div>
                                                    <div style={{ fontSize: '0.8rem', color: 'var(--color-primary-light)' }}>{job.company}</div>
                                                </div>
                                                <span className="badge badge-high" style={{ fontSize: '0.65rem' }}>#{ji + 1}</span>
                                            </div>
                                            <div style={{ fontSize: '0.8rem', color: 'var(--color-success)', fontWeight: 600, margin: '6px 0' }}>{job.estimatedSalary}</div>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                                {job.requiredSkills.map((s: string, si: number) => (
                                                    <span key={si} className={`badge ${job.matchedSkills.includes(s) ? 'badge-high' : 'badge-medium'}`} style={{ fontSize: '0.6rem', padding: '2px 6px' }}>
                                                        {job.matchedSkills.includes(s) ? '✓ ' : ''}{s}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}

            {/* ─── Profile Summary ─── */}
            <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                <h4 style={{ marginBottom: 'var(--space-md)' }}>Your Extracted Profile</h4>
                <div style={{ display: 'flex', gap: 'var(--space-xl)', flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>EXPERIENCE</div>
                        <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--color-primary-light)' }}>{result.profile.experienceYears} years</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>ROLES</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {result.profile.roles.map((r: string, i: number) => <span key={i} className="badge badge-high" style={{ textTransform: 'capitalize' }}>{r}</span>)}
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 4 }}>SKILLS</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {result.profile.skills.map((s: string, i: number) => <span key={i} className="badge badge-medium" style={{ textTransform: 'capitalize' }}>{s}</span>)}
                        </div>
                    </div>
                </div>
            </div>

            {/* Data provenance */}
            <div className="glass-card-sm" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <strong>Data Source:</strong> {result.dataProvenance.source} ({result.dataProvenance.period})<br />
                <strong>Note:</strong> {result.dataProvenance.note}
            </div>
        </div>
    );
}
