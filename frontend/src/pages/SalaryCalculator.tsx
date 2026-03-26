import React, { useState } from 'react';
import api from '../services/api';
import { SalaryCalculateInput, SalaryBreakdownResult } from '../types';
import TaxBreakdown from '../components/TaxBreakdown';

const defaultInput: SalaryCalculateInput = {
    grossSalary: 1200000,
    basicPercent: 40,
    hraPercent: 20,
    daPercent: 10,
    pfPercent: 12,
    regime: 'NEW',
    fyYear: '2025-26',
    pincode: '',
    additionalDeductions: 0,
};

export default function SalaryCalculator() {
    const [input, setInput] = useState<SalaryCalculateInput>(defaultInput);
    const [result, setResult] = useState<SalaryBreakdownResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [locationName, setLocationName] = useState('');

    const handleChange = (field: keyof SalaryCalculateInput, value: string | number) => {
        setInput((prev) => ({ ...prev, [field]: value }));
    };

    const handlePincodeChange = async (pincode: string) => {
        handleChange('pincode', pincode);
        if (pincode.length === 6) {
            try {
                const { data } = await api.get(`/location/${pincode}`);
                setLocationName(`${data.locality}, ${data.district}, ${data.state}`);
            } catch {
                setLocationName('');
            }
        } else {
            setLocationName('');
        }
    };

    const calculate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post('/salary/calculate', input);
            setResult(data);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Calculation failed');
        } finally {
            setLoading(false);
        }
    };

    const formatINR = (amount: number) =>
        new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <h1>🧮 Salary Calculator</h1>
                <p>Complete gross-to-net salary breakdown with India tax rules (FY 2025-26)</p>
            </div>

            <div className="calculator-layout">
                {/* Input Panel */}
                <div className="glass-card">
                    <h3 style={{ marginBottom: 'var(--space-lg)' }}>Salary Details</h3>

                    <form onSubmit={calculate}>
                        {/* Gross Salary */}
                        <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
                            <label className="form-label" htmlFor="gross-salary">Annual Gross Salary (₹)</label>
                            <input
                                id="gross-salary"
                                type="number"
                                className="form-input"
                                value={input.grossSalary}
                                onChange={(e) => handleChange('grossSalary', Number(e.target.value))}
                                min={0}
                                step={10000}
                                required
                            />
                        </div>

                        {/* Regime Toggle */}
                        <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
                            <label className="form-label">Tax Regime</label>
                            <div className="regime-toggle">
                                <button type="button" className={input.regime === 'NEW' ? 'active' : ''} onClick={() => handleChange('regime', 'NEW')}>
                                    New Regime
                                </button>
                                <button type="button" className={input.regime === 'OLD' ? 'active' : ''} onClick={() => handleChange('regime', 'OLD')}>
                                    Old Regime
                                </button>
                            </div>
                        </div>

                        {/* Component Percentages */}
                        <div className="grid-2" style={{ marginBottom: 'var(--space-lg)' }}>
                            <div className="form-group">
                                <label className="form-label" htmlFor="basic-pct">Basic (%)</label>
                                <input id="basic-pct" type="number" className="form-input" value={input.basicPercent} onChange={(e) => handleChange('basicPercent', Number(e.target.value))} min={0} max={100} />
                            </div>
                            <div className="form-group">
                                <label className="form-label" htmlFor="hra-pct">HRA (%)</label>
                                <input id="hra-pct" type="number" className="form-input" value={input.hraPercent} onChange={(e) => handleChange('hraPercent', Number(e.target.value))} min={0} max={100} />
                            </div>
                            <div className="form-group">
                                <label className="form-label" htmlFor="da-pct">DA (%)</label>
                                <input id="da-pct" type="number" className="form-input" value={input.daPercent} onChange={(e) => handleChange('daPercent', Number(e.target.value))} min={0} max={100} />
                            </div>
                            <div className="form-group">
                                <label className="form-label" htmlFor="pf-pct">PF (%)</label>
                                <input id="pf-pct" type="number" className="form-input" value={input.pfPercent} onChange={(e) => handleChange('pfPercent', Number(e.target.value))} min={0} max={100} />
                            </div>
                        </div>

                        {/* Pincode */}
                        <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
                            <label className="form-label" htmlFor="pincode">Pincode (for Professional Tax)</label>
                            <input
                                id="pincode"
                                type="text"
                                className="form-input"
                                value={input.pincode}
                                onChange={(e) => handlePincodeChange(e.target.value)}
                                placeholder="e.g. 400001"
                                maxLength={6}
                            />
                            {locationName && (
                                <span style={{ fontSize: '0.8rem', color: 'var(--color-success)', marginTop: '4px' }}>
                                    📍 {locationName}
                                </span>
                            )}
                        </div>

                        {/* Old regime deductions */}
                        {input.regime === 'OLD' && (
                            <div className="form-group" style={{ marginBottom: 'var(--space-lg)' }}>
                                <label className="form-label" htmlFor="deductions-80c">Additional Deductions (80C, 80D, etc.)</label>
                                <input
                                    id="deductions-80c"
                                    type="number"
                                    className="form-input"
                                    value={input.additionalDeductions}
                                    onChange={(e) => handleChange('additionalDeductions', Number(e.target.value))}
                                    min={0}
                                    placeholder="e.g. 150000"
                                />
                            </div>
                        )}

                        {error && <div className="alert alert-error">{error}</div>}

                        <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }} id="calculate-btn">
                            {loading ? 'Calculating...' : 'Calculate Salary Breakdown'}
                        </button>
                    </form>
                </div>

                {/* Results Panel */}
                <div className="result-section">
                    {result ? (
                        <TaxBreakdown result={result} formatINR={formatINR} />
                    ) : (
                        <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
                            <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>💰</div>
                            <h3 style={{ marginBottom: 'var(--space-sm)' }}>Enter your salary details</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                Fill in your gross salary and component percentages, then click Calculate to see the full breakdown.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
