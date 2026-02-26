import { useEffect, useState } from 'react';
import useAuthStore from '../store/useAuthStore';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogOut, LayoutDashboard, Users, Zap, Settings } from 'lucide-react';

const Navbar = () => {
    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);
    const navigate = useNavigate();
    const location = useLocation();
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    if (!user) return null;

    const initials = user.name
        ? user.name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
        : '?';

    return (
        <nav style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.875rem 2rem',
            background: scrolled ? 'var(--glass-bg)' : 'var(--surface)',
            backdropFilter: scrolled ? 'blur(20px)' : 'none',
            WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none',
            borderBottom: '1px solid var(--border)',
            boxShadow: scrolled ? 'var(--shadow-md)' : 'var(--shadow-sm)',
            position: 'sticky',
            top: 0,
            zIndex: 100,
            transition: 'all 0.3s ease',
        }}>
            {/* Brand */}
            <div
                style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer' }}
                onClick={() => navigate('/dashboard')}
            >
                <div style={{
                    width: 34, height: 34, borderRadius: '10px',
                    background: 'linear-gradient(135deg, var(--primary), #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1rem', boxShadow: '0 4px 12px var(--primary-glow)',
                }}>
                    🎨
                </div>
                <span style={{
                    fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.03em',
                    background: 'linear-gradient(135deg, var(--primary), #8b5cf6)',
                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                }}>
                    Vividly
                </span>
                <span style={{
                    fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.06em',
                    background: 'rgba(99,102,241,0.15)', color: 'var(--primary)',
                    padding: '2px 7px', borderRadius: '20px', marginLeft: '2px',
                }}>
                    BETA
                </span>
            </div>

            {/* Nav Links */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                {[
                    { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
                ].map(({ to, label, Icon }) => {
                    const isActive = location.pathname === to;
                    return (
                        <button
                            key={to}
                            onClick={() => navigate(to)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '0.4rem',
                                padding: '0.45rem 0.9rem', borderRadius: '10px',
                                border: 'none', cursor: 'pointer',
                                fontSize: '0.855rem', fontWeight: isActive ? 600 : 500,
                                background: isActive ? 'rgba(99,102,241,0.12)' : 'transparent',
                                color: isActive ? 'var(--primary)' : 'var(--text-muted)',
                                transition: 'all 0.2s',
                            }}
                            onMouseEnter={e => {
                                if (!isActive) {
                                    e.currentTarget.style.background = 'var(--surface-2)';
                                    e.currentTarget.style.color = 'var(--text-main)';
                                }
                            }}
                            onMouseLeave={e => {
                                if (!isActive) {
                                    e.currentTarget.style.background = 'transparent';
                                    e.currentTarget.style.color = 'var(--text-muted)';
                                }
                            }}
                        >
                            <Icon size={15} />
                            {label}
                        </button>
                    );
                })}
            </div>

            {/* Right: User + Logout */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {/* Live indicator */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <div style={{
                        width: 7, height: 7, borderRadius: '50%', background: '#10b981',
                        animation: 'pulse-dot 2s infinite',
                        boxShadow: '0 0 6px #10b981',
                    }} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        Online
                    </span>
                </div>

                <div style={{ width: 1, height: 22, background: 'var(--border)' }} />

                {/* User avatar + name */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '0.55rem',
                    padding: '0.3rem 0.7rem 0.3rem 0.3rem',
                    borderRadius: '20px',
                    border: '1px solid var(--border)',
                    background: 'var(--surface-2)',
                    cursor: 'default',
                }}>
                    {user.avatar
                        ? <img
                            src={user.avatar}
                            alt={user.name}
                            style={{
                                width: 28, height: 28, borderRadius: '50%',
                                border: '2px solid var(--primary)',
                                objectFit: 'cover',
                            }}
                        />
                        : <div style={{
                            width: 28, height: 28, borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--primary), #8b5cf6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'white', fontSize: '0.7rem', fontWeight: 700,
                            flexShrink: 0,
                            border: '2px solid rgba(99,102,241,0.3)',
                        }}>
                            {initials}
                        </div>
                    }
                    <span style={{ fontSize: '0.83rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {user.name}
                    </span>
                </div>

                {/* Logout */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <button
                        title="Settings"
                        style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            width: 36, height: 36, borderRadius: '10px',
                            background: 'var(--surface-2)', border: '1px solid var(--border)',
                            color: 'var(--text-muted)', cursor: 'pointer',
                            transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => {
                            e.currentTarget.style.color = 'var(--primary)';
                            e.currentTarget.style.borderColor = 'var(--primary)';
                        }}
                        onMouseLeave={e => {
                            e.currentTarget.style.color = 'var(--text-muted)';
                            e.currentTarget.style.borderColor = 'var(--border)';
                        }}
                    >
                        <Settings size={18} />
                    </button>
                    <button
                        onClick={handleLogout}
                        title="Sign Out"
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.35rem',
                            padding: '0 0.8rem', height: 36, borderRadius: '10px',
                            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                            color: 'var(--danger)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600,
                            transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => {
                            e.currentTarget.style.background = 'rgba(239,68,68,0.15)';
                        }}
                        onMouseLeave={e => {
                            e.currentTarget.style.background = 'rgba(239,68,68,0.08)';
                        }}
                    >
                        <LogOut size={14} />
                        Sign Out
                    </button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
