import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import api from '../lib/axios';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [focused, setFocused] = useState('');
    const login = useAuthStore((state) => state.login);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const { data } = await api.post('/auth/register', { name, email, password });
            login(data);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to register. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const strength = password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;
    const strengthColors = ['', '#ef4444', '#f59e0b', '#10b981'];
    const strengthLabels = ['', 'Weak', 'Fair', 'Strong'];

    return (
        <div className="auth-layout">
            {/* Animated background blobs */}
            <div className="auth-bg-blob" style={{
                width: 500, height: 500, top: '-150px', right: '-100px',
                background: 'radial-gradient(circle, #8b5cf6, #6366f1)',
                animationDelay: '0s',
            }} />
            <div className="auth-bg-blob" style={{
                width: 350, height: 350, bottom: '-100px', left: '-80px',
                background: 'radial-gradient(circle, #06b6d4, #3b82f6)',
                animationDelay: '4s', animationDuration: '11s',
            }} />
            <div className="auth-bg-blob" style={{
                width: 220, height: 220, top: '55%', right: '25%',
                background: 'radial-gradient(circle, #ec4899, #8b5cf6)',
                animationDelay: '2s', animationDuration: '9s',
            }} />

            <div className="auth-card glass" style={{ maxWidth: 440 }}>
                {/* Logo + Header */}
                <div className="auth-header">
                    <div style={{
                        width: 60, height: 60, borderRadius: '18px', margin: '0 auto 1rem',
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.8rem', boxShadow: '0 10px 30px rgba(99,102,241,0.45)',
                        animation: 'scaleIn 0.5s ease',
                    }}>
                        ✏️
                    </div>
                    <h1 className="gradient-text" style={{ fontSize: '1.9rem' }}>Create Account</h1>
                    <p style={{ marginTop: '0.45rem', fontSize: '0.9rem' }}>
                        Join Vividly and start collaborating in real time
                    </p>
                </div>

                {/* Error */}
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
                    {/* Name */}
                    <div className="input-group">
                        <label className="input-label">Full Name</label>
                        <div style={{ position: 'relative' }}>
                            <span style={{
                                position: 'absolute', left: '0.9rem', top: '50%',
                                transform: 'translateY(-50%)', fontSize: '1rem', pointerEvents: 'none',
                                opacity: focused === 'name' || name ? 1 : 0.5,
                                transition: 'opacity 0.2s',
                            }}>
                                👤
                            </span>
                            <input
                                type="text"
                                className="input-field"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                onFocus={() => setFocused('name')}
                                onBlur={() => setFocused('')}
                                required
                                placeholder="John Doe"
                                style={{ paddingLeft: '2.5rem' }}
                            />
                        </div>
                    </div>

                    {/* Email */}
                    <div className="input-group">
                        <label className="input-label">Email Address</label>
                        <div style={{ position: 'relative' }}>
                            <span style={{
                                position: 'absolute', left: '0.9rem', top: '50%',
                                transform: 'translateY(-50%)', fontSize: '1rem', pointerEvents: 'none',
                                opacity: focused === 'email' || email ? 1 : 0.5,
                                transition: 'opacity 0.2s',
                            }}>
                                ✉️
                            </span>
                            <input
                                type="email"
                                className="input-field"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onFocus={() => setFocused('email')}
                                onBlur={() => setFocused('')}
                                required
                                placeholder="you@example.com"
                                style={{ paddingLeft: '2.5rem' }}
                            />
                        </div>
                    </div>

                    {/* Password */}
                    <div className="input-group" style={{ marginBottom: '0.5rem' }}>
                        <label className="input-label">Password</label>
                        <div style={{ position: 'relative' }}>
                            <span style={{
                                position: 'absolute', left: '0.9rem', top: '50%',
                                transform: 'translateY(-50%)', fontSize: '1rem', pointerEvents: 'none',
                                opacity: focused === 'pass' || password ? 1 : 0.5,
                                transition: 'opacity 0.2s',
                            }}>
                                🔒
                            </span>
                            <input
                                type={showPass ? 'text' : 'password'}
                                className="input-field"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                onFocus={() => setFocused('pass')}
                                onBlur={() => setFocused('')}
                                required
                                placeholder="Min. 6 characters"
                                minLength={6}
                                style={{ paddingLeft: '2.5rem', paddingRight: '3rem' }}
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

                    {/* Password strength bar */}
                    {password.length > 0 && (
                        <div style={{ marginBottom: '1.25rem', animation: 'fadeIn 0.3s ease' }}>
                            <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                                {[1, 2, 3].map(i => (
                                    <div key={i} style={{
                                        flex: 1, height: 3, borderRadius: 4,
                                        background: i <= strength ? strengthColors[strength] : 'var(--border)',
                                        transition: 'background 0.3s',
                                    }} />
                                ))}
                            </div>
                            <span style={{ fontSize: '0.75rem', color: strengthColors[strength], fontWeight: 600 }}>
                                {strengthLabels[strength]}
                            </span>
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary w-full"
                        disabled={loading}
                        style={{ padding: '0.85rem', fontSize: '0.95rem', marginBottom: '1.25rem', marginTop: password.length === 0 ? '1rem' : '0' }}
                    >
                        {loading ? (
                            <>
                                <span style={{
                                    width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)',
                                    borderTopColor: 'white', borderRadius: '50%',
                                    animation: 'spin 0.7s linear infinite', display: 'inline-block',
                                }} />
                                Creating Account…
                            </>
                        ) : 'Create Account →'}
                    </button>
                </form>

                <p style={{ textAlign: 'center', fontSize: '0.875rem' }}>
                    Already have an account?{' '}
                    <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
