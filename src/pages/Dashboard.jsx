import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import useRoomStore from '../store/useRoomStore';
import api from '../lib/axios';
import Navbar from '../components/Navbar';
import { Users, Plus, ArrowRight, Clock, Zap, Share2, Trash2, Search, Link as LinkIcon, Check, Lock, Unlock, Settings as SettingsIcon } from 'lucide-react';
import useSocketStore from '../store/useSocketStore';

// LocalStorage key for recent rooms
const RECENT_ROOMS_KEY = 'rc_recent_rooms';

const getRecentRooms = () => {
    try {
        return JSON.parse(localStorage.getItem(RECENT_ROOMS_KEY) || '[]');
    } catch {
        return [];
    }
};

const addRecentRoom = (room) => {
    const rooms = getRecentRooms().filter(r => r.roomId !== room.roomId);
    const updated = [{ roomId: room.roomId, name: room.name, ts: Date.now() }, ...rooms].slice(0, 5);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(updated));
};

const removeRecentRoom = (roomId) => {
    const updated = getRecentRooms().filter(r => r.roomId !== roomId);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(updated));
};

const Dashboard = () => {
    const user = useAuthStore((state) => state.user);
    const setRoom = useRoomStore((state) => state.setRoom);
    const navigate = useNavigate();

    const [roomId, setRoomId] = useState('');
    const [roomName, setRoomName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [recentRooms, setRecentRooms] = useState(getRecentRooms());
    const [searchQuery, setSearchQuery] = useState('');
    const [placeholder, setPlaceholder] = useState("Rajat's Room");
    const [roomCounts, setRoomCounts] = useState({});
    const [copiedId, setCopiedId] = useState(null);
    const [isPrivate, setIsPrivate] = useState(false);

    const socket = useSocketStore((state) => state.socket);

    // Dynamic Placeholders
    useEffect(() => {
        const names = [
            "The Midnight Brainstorm",
            "Pixel Playground",
            "Logic Labyrinth",
            "Dreamers Workshop",
            "Code Canvas",
            "The Idea Factory",
            "Sketch Station"
        ];
        let i = 0;
        const interval = setInterval(() => {
            setPlaceholder(names[i]);
            i = (i + 1) % names.length;
        }, 3000);
        return () => clearInterval(interval);
    }, []);

    // Live Counts
    useEffect(() => {
        if (!socket) return;
        socket.emit('request_room_counts');
        socket.on('room_counts_update', (counts) => setRoomCounts(counts));
        return () => socket.off('room_counts_update');
    }, [socket]);

    const goToRoom = (data) => {
        addRecentRoom(data);
        setRecentRooms(getRecentRooms());
        setRoom(data);
        navigate(`/room/${data.roomId}`);
    };

    const handleCreateRoom = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post('/rooms', { name: roomName || `${user?.name}'s Room` });
            goToRoom(data);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create room');
        } finally {
            setLoading(false);
        }
    };

    const handleJoinRoom = async (e) => {
        e.preventDefault();
        if (!roomId.trim()) return;
        setLoading(true);
        setError('');
        try {
            const { data } = await api.get(`/rooms/${roomId.trim()}`);
            goToRoom(data);
        } catch (err) {
            setError(err.response?.data?.message || 'Room not found or invalid ID');
        } finally {
            setLoading(false);
        }
    };

    const handleRecentRoomClick = async (rr) => {
        setLoading(true);
        setError('');
        try {
            const { data } = await api.get(`/rooms/${rr.roomId}`);
            goToRoom(data);
        } catch (err) {
            setError('Room no longer exists.');
            removeRecentRoom(rr.roomId);
            setRecentRooms(getRecentRooms());
        } finally {
            setLoading(false);
        }
    };

    const copyInviteLink = (id) => {
        const link = `${window.location.origin}/room/${id}`;
        navigator.clipboard.writeText(link);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const filteredRooms = recentRooms.filter(r =>
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.roomId.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const greetingHour = new Date().getHours();
    const greeting = greetingHour < 12 ? 'Good morning' : greetingHour < 17 ? 'Good afternoon' : 'Good evening';

    return (
        <div className="app-container" style={{ background: 'var(--bg-color)' }}>
            <Navbar />

            <main style={{ maxWidth: '1080px', margin: '0 auto', width: '100%', padding: '0 2rem 4rem' }}>

                {/* ── Hero Header ──────────────────────────────────────────── */}
                <div style={{
                    padding: '3rem 0 2.5rem',
                    animation: 'slideUp 0.5s ease',
                }}>
                    <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--primary)', textTransform: 'uppercase' }}>
                            ⚡ Vividly Collaborative
                        </span>
                    </div>
                    <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', lineHeight: 1.1, marginBottom: '0.7rem' }}>
                        {greeting},{' '}
                        <span className="gradient-text">{user?.name?.split(' ')[0]}</span> 👋
                    </h1>
                    <p style={{ fontSize: '1.05rem', maxWidth: '520px', lineHeight: 1.7 }}>
                        Create or join a room to start drawing, sharing screens, and chatting in real time.
                    </p>
                </div>

                {/* ── Error ───────────────────────────────────────────────── */}
                {error && (
                    <div style={{
                        background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
                        color: 'var(--danger)', borderRadius: 'var(--radius)', padding: '0.85rem 1.1rem',
                        fontSize: '0.875rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
                        animation: 'slideDown 0.25s ease',
                    }}>
                        ⚠️ {error}
                    </div>
                )}

                {/* ── Cards Grid ──────────────────────────────────────────── */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                    gap: '1.5rem',
                    marginBottom: '2.5rem',
                }}>
                    {/* Create Room Card */}
                    <div className="glass-panel" style={{
                        padding: '2rem',
                        background: 'linear-gradient(135deg, rgba(99,102,241,0.06), rgba(139,92,246,0.03))',
                        borderColor: 'rgba(99,102,241,0.18)',
                        position: 'relative',
                        overflow: 'hidden',
                    }}>
                        {/* Decorative circle */}
                        <div style={{
                            position: 'absolute', top: '-30px', right: '-30px',
                            width: 100, height: 100, borderRadius: '50%',
                            background: 'radial-gradient(circle, rgba(99,102,241,0.15), transparent)',
                            pointerEvents: 'none',
                        }} />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '1.5rem' }}>
                            <div style={{
                                width: 40, height: 40, borderRadius: '12px',
                                background: 'linear-gradient(135deg, var(--primary), #8b5cf6)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                boxShadow: '0 4px 12px var(--primary-glow)',
                            }}>
                                <Plus size={20} color="white" />
                            </div>
                            <div>
                                <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Create Room</h2>
                                <p style={{ fontSize: '0.78rem', margin: 0 }}>Start a new board</p>
                            </div>
                        </div>
                        <form onSubmit={handleCreateRoom}>
                            <div className="input-group">
                                <label className="input-label">Room Name</label>
                                <input
                                    type="text"
                                    className="input-field"
                                    value={roomName}
                                    onChange={(e) => setRoomName(e.target.value)}
                                    placeholder={placeholder}
                                />
                            </div>
                            {/* Privacy Toggle */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.2rem', padding: '0 0.2rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    {isPrivate ? <Lock size={14} color="var(--primary)" /> : <Unlock size={14} color="var(--text-muted)" />}
                                    <span style={{ fontSize: '0.8rem', fontWeight: 500, color: isPrivate ? 'var(--text-main)' : 'var(--text-muted)' }}>
                                        {isPrivate ? 'Private Room' : 'Public Room'}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsPrivate(!isPrivate)}
                                    style={{
                                        width: '36px', height: '18px', borderRadius: '10px',
                                        background: isPrivate ? 'var(--primary)' : 'var(--border)',
                                        position: 'relative', border: 'none', cursor: 'pointer',
                                        transition: 'all 0.3s'
                                    }}
                                >
                                    <div style={{
                                        position: 'absolute', top: '3px', left: isPrivate ? '21px' : '3px',
                                        width: '12px', height: '12px', borderRadius: '50%',
                                        background: 'white', transition: 'all 0.3s'
                                    }} />
                                </button>
                            </div>
                            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                                {loading ? (
                                    <>
                                        <span style={{
                                            width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)',
                                            borderTopColor: 'white', borderRadius: '50%',
                                            animation: 'spin 0.7s linear infinite', display: 'inline-block',
                                        }} />
                                        Creating…
                                    </>
                                ) : <><Plus size={16} /> Create Room</>}
                            </button>
                        </form>
                    </div>

                    {/* Join Room Card */}
                    <div className="glass-panel" style={{
                        padding: '2rem',
                        position: 'relative', overflow: 'hidden',
                    }}>
                        <div style={{
                            position: 'absolute', bottom: '-30px', left: '-30px',
                            width: 100, height: 100, borderRadius: '50%',
                            background: 'radial-gradient(circle, rgba(16,185,129,0.12), transparent)',
                            pointerEvents: 'none',
                        }} />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '1.5rem' }}>
                            <div style={{
                                width: 40, height: 40, borderRadius: '12px',
                                background: 'linear-gradient(135deg, #10b981, #06b6d4)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                boxShadow: '0 4px 12px rgba(16,185,129,0.3)',
                            }}>
                                <Users size={20} color="white" />
                            </div>
                            <div>
                                <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Join Room</h2>
                                <p style={{ fontSize: '0.78rem', margin: 0 }}>Enter with a Room ID</p>
                            </div>
                        </div>
                        <form onSubmit={handleJoinRoom}>
                            <div className="input-group">
                                <label className="input-label">Room ID</label>
                                <input
                                    type="text"
                                    className="input-field"
                                    value={roomId}
                                    onChange={(e) => setRoomId(e.target.value)}
                                    required
                                    placeholder="Paste Room ID here"
                                />
                            </div>
                            <button type="submit" className="btn btn-outline w-full" disabled={loading}>
                                {loading ? (
                                    <>
                                        <span style={{
                                            width: 14, height: 14, border: '2px solid var(--border)',
                                            borderTopColor: 'var(--primary)', borderRadius: '50%',
                                            animation: 'spin 0.7s linear infinite', display: 'inline-block',
                                        }} />
                                        Joining…
                                    </>
                                ) : <><ArrowRight size={16} /> Join Room</>}
                            </button>
                        </form>
                    </div>
                </div>

                {/* ── Feature Pills ─────────────────────────────────────────── */}
                <div style={{
                    display: 'flex', flexWrap: 'wrap', gap: '0.6rem',
                    marginBottom: '3rem',
                }}>
                    {[
                        { emoji: '✏️', label: 'Real-time Drawing' },
                        { emoji: '🖼️', label: 'Shape Tools' },
                        { emoji: '💬', label: 'Live Chat' },
                        { emoji: '👤', label: 'Live Cursors' },
                        { emoji: '🖥️', label: 'Screen Share' },
                        { emoji: '↩️', label: 'Undo / Redo' },
                        { emoji: '💾', label: 'Save as PNG' },
                    ].map(f => (
                        <div key={f.label} style={{
                            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                            padding: '0.4rem 0.9rem', borderRadius: '20px',
                            background: 'var(--surface)', border: '1px solid var(--border)',
                            fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-muted)',
                        }}>
                            <span>{f.emoji}</span> {f.label}
                        </div>
                    ))}
                </div>

                {/* ── Recent Rooms ─────────────────────────────────────────── */}
                {recentRooms.length > 0 && (
                    <div style={{ animation: 'fadeIn 0.5s ease' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Clock size={16} color="var(--text-muted)" />
                                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
                                    Recent Rooms
                                </h3>
                            </div>
                            {/* Global Search Bar */}
                            <div style={{ position: 'relative', width: '200px' }}>
                                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="text"
                                    placeholder="Search rooms..."
                                    className="input-field"
                                    style={{ padding: '0.4rem 0.8rem 0.4rem 2rem', fontSize: '0.75rem', height: '32px' }}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                            gap: '0.85rem',
                        }}>
                            {filteredRooms.map((rr) => (
                                <div
                                    key={rr.roomId}
                                    className="glass-panel"
                                    style={{
                                        padding: '1rem 1.1rem',
                                        display: 'flex', flexWrap: 'wrap', alignItems: 'center',
                                        justifyContent: 'space-between', gap: '0.6rem',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                    }}
                                    onClick={() => handleRecentRoomClick(rr)}
                                    onMouseEnter={e => {
                                        e.currentTarget.style.borderColor = 'var(--primary)';
                                        e.currentTarget.style.boxShadow = '0 4px 20px var(--primary-glow)';
                                    }}
                                    onMouseLeave={e => {
                                        e.currentTarget.style.borderColor = 'var(--border)';
                                        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                                        <div style={{
                                            width: 34, height: 34, borderRadius: '10px',
                                            background: 'linear-gradient(135deg, var(--primary), #8b5cf6)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontSize: '1rem', flexShrink: 0,
                                        }}>
                                            🎨
                                        </div>
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{
                                                fontSize: '0.875rem', fontWeight: 600,
                                                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                            }}>
                                                {rr.name}
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                                    {new Date(rr.ts).toLocaleDateString()}
                                                </div>
                                                {roomCounts[rr.roomId] > 0 && (
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', marginRight: '4px' }}>
                                                            {[...Array(Math.min(3, roomCounts[rr.roomId]))].map((_, i) => (
                                                                <div key={i} style={{
                                                                    width: 16, height: 16, borderRadius: '50%',
                                                                    background: `hsl(${i * 120}, 70%, 60%)`,
                                                                    border: '1.5px solid var(--surface)',
                                                                    marginLeft: i === 0 ? 0 : -6,
                                                                    fontSize: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                    color: 'white', fontWeight: 800
                                                                }}>
                                                                    {i === 2 && roomCounts[rr.roomId] > 3 ? '+' : ''}
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.7rem', color: '#10b981', fontWeight: 600 }}>
                                                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                                                            {roomCounts[rr.roomId]} online
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', flexShrink: 0 }}>
                                        <button
                                            title="Copy Invite Link"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                copyInviteLink(rr.roomId);
                                            }}
                                            style={{
                                                background: 'none', border: 'none', cursor: 'pointer',
                                                color: copiedId === rr.roomId ? '#10b981' : 'var(--text-muted)', padding: '5px', borderRadius: '6px',
                                                display: 'flex', alignItems: 'center',
                                                transition: 'all 0.15s',
                                            }}
                                        >
                                            {copiedId === rr.roomId ? <Check size={14} /> : <LinkIcon size={14} />}
                                        </button>
                                        <button
                                            title="Remove"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeRecentRoom(rr.roomId);
                                                setRecentRooms(getRecentRooms());
                                            }}
                                            style={{
                                                background: 'none', border: 'none', cursor: 'pointer',
                                                color: 'var(--text-muted)', padding: '5px', borderRadius: '6px',
                                                display: 'flex', alignItems: 'center',
                                                transition: 'color 0.15s',
                                            }}
                                            onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                                            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                        <ArrowRight size={15} color="var(--primary)" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Dashboard;
