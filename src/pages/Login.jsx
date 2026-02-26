import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import api from '../lib/axios';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);
    const login = useAuthStore((state) => state.login);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const { data } = await api.post('/auth/login', { email, password });
            login(data);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Invalid credentials. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-layout">
            {/* Background blobs */}
            <div className="auth-bg-blob" style={{
                width: 400, height: 400, top: '-100px', left: '-100px',
                background: 'radial-gradient(circle, #6366f1, #8b5cf6)',
                animationDelay: '0s',
            }} />
            <div className="auth-bg-blob" style={{
                width: 300, height: 300, bottom: '-80px', right: '-60px',
                background: 'radial-gradient(circle, #ec4899, #8b5cf6)',
                animationDelay: '3s',
                animationDuration: '10s',
            }} />
            <div className="auth-bg-blob" style={{
                width: 200, height: 200, top: '60%', left: '30%',
                background: 'radial-gradient(circle, #06b6d4, #6366f1)',
                animationDelay: '5s',
                animationDuration: '12s',
            }} />

            <div className="auth-card glass">
                {/* Logo */}
                <div className="auth-header">
                    <div style={{
                        width: 56, height: 56, borderRadius: '16px', margin: '0 auto 1rem',
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.6rem', boxShadow: '0 8px 24px rgba(99,102,241,0.4)',
                    }}>
                        🎨
                    </div>
                    <h1 className="gradient-text" style={{ fontSize: '1.8rem' }}>Welcome back</h1>
                    <p style={{ marginTop: '0.4rem', fontSize: '0.9rem' }}>
                        Sign in to your collaborative workspace
                    </p>
                </div>

                {error && (
                    <div style={{
                        background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
                        color: 'var(--danger)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem',
                        fontSize: '0.85rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
                        animation: 'slideDown 0.25s ease',
                    }}>
                        ⚠️ {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label className="input-label">Email Address</label>
                        <input
                            type="email" className="input-field" value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required placeholder="you@example.com"
                        />
                    </div>

                    <div className="input-group" style={{ marginBottom: '1.5rem' }}>
                        <label className="input-label">Password</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type={showPass ? 'text' : 'password'}
                                className="input-field" value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required placeholder="••••••••"
                                style={{ paddingRight: '3rem' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPass(p => !p)}
                                style={{
                                    position: 'absolute', right: '0.75rem', top: '50%',
                                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                                    cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1rem',
                                }}
                            >
                                {showPass ? '🙈' : '👁️'}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit" className="btn btn-primary w-full"
                        disabled={loading}
                        style={{ padding: '0.85rem', fontSize: '0.95rem', marginBottom: '1.25rem' }}
                    >
                        {loading ? (
                            <>
                                <span style={{
                                    width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)',
                                    borderTopColor: 'white', borderRadius: '50%',
                                    animation: 'spin 0.7s linear infinite', display: 'inline-block',
                                }} />
                                Signing in…
                            </>
                        ) : 'Sign In →'}
                    </button>
                </form>

                <p style={{ textAlign: 'center', fontSize: '0.875rem' }}>
                    Don't have an account?{' '}
                    <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
                        Create one free
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
