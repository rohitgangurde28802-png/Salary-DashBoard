import React from 'react';
import { SalaryBreakdownResult } from '../types';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Props {
    result: SalaryBreakdownResult;
    formatINR: (amount: number) => string;
}

const COLORS = ['#667eea', '#7c94f4', '#f093fb', '#48bb78', '#ecc94b', '#fc8181', '#63b3ed'];

export default function TaxBreakdown({ result, formatINR }: Props) {
    // Pie chart data: deductions vs take-home
    const pieData = [
        { name: 'Take Home', value: result.netAnnual, color: '#48bb78' },
        { name: 'Income Tax', value: result.deductions.incomeTax, color: '#fc8181' },
        { name: 'PF (Employee)', value: result.deductions.pfEmployee, color: '#667eea' },
        { name: 'Prof. Tax', value: result.deductions.professionalTax, color: '#ecc94b' },
        { name: 'Cess', value: result.deductions.cess, color: '#f093fb' },
        { name: 'Surcharge', value: result.deductions.surcharge, color: '#63b3ed' },
    ].filter((d) => d.value > 0);

    // Bar chart: slab-wise tax
    const slabData = result.taxSlabBreakdown.map((s) => ({
        name: s.slab.replace(/₹/g, '').trim(),
        tax: s.tax,
        rate: `${s.rate}%`,
    }));

    return (
        <div className="animate-fade-in">
            {/* Net Salary Card */}
            <div className="stat-card" style={{ marginBottom: 'var(--space-lg)', textAlign: 'center' }}>
                <div className="stat-label">NET ANNUAL SALARY</div>
                <div className="stat-value" style={{ fontSize: '2rem' }}>{formatINR(result.netAnnual)}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
                    {formatINR(result.netMonthly)} / month
                </div>
                <div style={{ marginTop: 'var(--space-sm)', display: 'flex', justifyContent: 'center', gap: 'var(--space-md)' }}>
                    <span className={`badge badge-${result.regime === 'NEW' ? 'high' : 'medium'}`}>{result.regime} Regime</span>
                    <span className="badge badge-high">
                        <span className="confidence-dot high"></span>
                        {result.confidence.tax} Confidence
                    </span>
                </div>
            </div>

            {/* Components Card */}
            <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                <h4 style={{ marginBottom: 'var(--space-md)' }}>Salary Components</h4>
                <div className="grid-2" style={{ gap: 'var(--space-sm)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Basic</span>
                        <span>{formatINR(result.components.basic)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>HRA</span>
                        <span>{formatINR(result.components.hra)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>DA</span>
                        <span>{formatINR(result.components.da)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Special Allowances</span>
                        <span>{formatINR(result.components.specialAllowances)}</span>
                    </div>
                </div>
                <div className="divider" />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>Gross Salary</span>
                    <span>{formatINR(result.gross)}</span>
                </div>
            </div>

            {/* Deductions Card */}
            <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                <h4 style={{ marginBottom: 'var(--space-md)' }}>Deductions</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                    <Row label="PF (Employee)" value={formatINR(result.deductions.pfEmployee)} />
                    <Row label="PF (Employer)" value={formatINR(result.deductions.pfEmployer)} note="Employer's contribution" />
                    <Row label="Professional Tax" value={formatINR(result.deductions.professionalTax)} />
                    <Row label="Income Tax" value={formatINR(result.deductions.incomeTax)} color="var(--color-danger)" />
                    <Row label="Cess (4%)" value={formatINR(result.deductions.cess)} />
                    {result.deductions.surcharge > 0 && (
                        <Row label="Surcharge" value={formatINR(result.deductions.surcharge)} />
                    )}
                </div>
                <div className="divider" />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--color-danger)' }}>
                    <span>Total Deductions</span>
                    <span>{formatINR(result.deductions.totalDeductions)}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 'var(--space-sm)' }}>
                    Effective Tax Rate: {result.effectiveTaxRate}%
                </div>
            </div>

            {/* Tax Slab Breakdown */}
            <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                <h4 style={{ marginBottom: 'var(--space-md)' }}>Tax Slab Breakdown ({result.regime} Regime)</h4>
                <table className="slab-table">
                    <thead>
                        <tr>
                            <th>Slab</th>
                            <th>Rate</th>
                            <th>Taxable</th>
                            <th>Tax</th>
                        </tr>
                    </thead>
                    <tbody>
                        {result.taxSlabBreakdown.map((s, i) => (
                            <tr key={i} className={s.tax > 0 ? 'slab-row-highlighted' : ''}>
                                <td>{s.slab}</td>
                                <td>{s.rate}%</td>
                                <td>{formatINR(s.taxableAmount)}</td>
                                <td>{formatINR(s.tax)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Donut Chart */}
            <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                <h4 style={{ marginBottom: 'var(--space-md)' }}>Salary Distribution</h4>
                <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                        <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={3}
                            dataKey="value"
                            stroke="none"
                        >
                            {pieData.map((entry, index) => (
                                <Cell key={index} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip
                            formatter={(value: number) => formatINR(value)}
                            contentStyle={{
                                background: 'var(--bg-secondary)',
                                border: '1px solid var(--border-color)',
                                borderRadius: 'var(--radius-md)',
                                color: 'var(--text-primary)',
                            }}
                        />
                        <Legend
                            wrapperStyle={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>

            {/* Slab Bar Chart */}
            {slabData.length > 0 && (
                <div className="glass-card" style={{ marginBottom: 'var(--space-lg)' }}>
                    <h4 style={{ marginBottom: 'var(--space-md)' }}>Slab-wise Tax</h4>
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={slabData} layout="vertical">
                            <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                            <YAxis type="category" dataKey="rate" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} width={50} />
                            <Tooltip
                                formatter={(value: number) => formatINR(value)}
                                contentStyle={{
                                    background: 'var(--bg-secondary)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: 'var(--radius-md)',
                                    color: 'var(--text-primary)',
                                }}
                            />
                            <Bar dataKey="tax" radius={[0, 6, 6, 0]}>
                                {slabData.map((_, index) => (
                                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* Data Provenance */}
            <div className="glass-card-sm" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <strong>Data Provenance:</strong> {result.dataProvenance.taxSource}<br />
                <strong>Last Updated:</strong> {result.dataProvenance.updated} •
                <strong style={{ marginLeft: '4px' }}>Tax Confidence:</strong> <span className="confidence-dot high"></span> {result.confidence.tax}
            </div>
        </div>
    );
}

function Row({ label, value, color, note }: { label: string; value: string; color?: string; note?: string }) {
    return (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', alignItems: 'center' }}>
            <div>
                <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                {note && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '4px' }}>({note})</span>}
            </div>
            <span style={{ color: color || 'var(--text-primary)' }}>{value}</span>
        </div>
    );
}
