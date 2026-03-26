import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import SalaryCalculator from './pages/SalaryCalculator';
import Benchmarks from './pages/Benchmarks';
import ResumeParser from './pages/ResumeParser';
import MarketWorth from './pages/MarketWorth';

function PrivateRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
                <div className="loading-shimmer" style={{ width: 200, height: 40, borderRadius: 'var(--radius-md)' }} />
            </div>
        );
    }

    return isAuthenticated ? <Layout>{children}</Layout> : <Navigate to="/login" replace />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) return null;
    return isAuthenticated ? <Navigate to="/dashboard" replace /> : <>{children}</>;
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    {/* Public routes */}
                    <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
                    <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

                    {/* Protected routes */}
                    <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                    <Route path="/calculator" element={<PrivateRoute><SalaryCalculator /></PrivateRoute>} />
                    <Route path="/benchmarks" element={<PrivateRoute><Benchmarks /></PrivateRoute>} />
                    <Route path="/resume" element={<PrivateRoute><ResumeParser /></PrivateRoute>} />
                    <Route path="/market-worth" element={<PrivateRoute><MarketWorth /></PrivateRoute>} />

                    {/* Default redirect */}
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}
