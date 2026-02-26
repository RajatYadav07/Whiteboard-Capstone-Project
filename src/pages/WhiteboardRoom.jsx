import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import useRoomStore from '../store/useRoomStore';
import useSocketStore from '../store/useSocketStore';
import api from '../lib/axios';

import Chat from '../components/Chat';
import WhiteboardCanvas from '../components/WhiteboardCanvas';
import ScreenShareViewer from '../components/ScreenShareViewer';
import {
    Pen, Eraser, Trash2, Undo, Redo, Download,
    ScreenShare, Copy, Minus, Square, Circle, Users,
    LogOut, Monitor,
} from 'lucide-react';

const WhiteboardRoom = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const room = useRoomStore((state) => state.currentRoom);
    const setRoom = useRoomStore((state) => state.setRoom);
    const clearRoom = useRoomStore((state) => state.clearRoom);

    const initSocket = useSocketStore((state) => state.initSocket);
    const disconnectSocket = useSocketStore((state) => state.disconnectSocket);
    const socket = useSocketStore((state) => state.socket);

    const [loading, setLoading] = useState(!room);
    const [error, setError] = useState('');

    // Canvas controls
    const [tool, setTool] = useState('pencil');
    const [color, setColor] = useState('#6366f1');
    const [size, setSize] = useState(3);
    const [clearTrigger, setClearTrigger] = useState(false);

    // Screen sharing
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [isSharer, setIsSharer] = useState(false);

    // Participants
    const [participants, setParticipants] = useState([user]);

    const colors = ['#f8fafc', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4'];

    const tools = [
        { id: 'pencil', icon: <Pen size={20} />, label: 'Pencil' },
        { id: 'eraser', icon: <Eraser size={20} />, label: 'Eraser' },
        { id: 'line', icon: <Minus size={20} />, label: 'Line' },
        { id: 'rect', icon: <Square size={20} />, label: 'Rectangle' },
        { id: 'circle', icon: <Circle size={20} />, label: 'Circle' },
    ];

    // ─── Fetch Room ───────────────────────────────────────────────────────────
    useEffect(() => {
        const fetchRoom = async () => {
            try {
                const { data } = await api.get(`/rooms/${id}`);
                setRoom(data);
            } catch {
                setError('Room not found or you do not have access.');
                setTimeout(() => navigate('/dashboard'), 3000);
            } finally {
                setLoading(false);
            }
        };
        if (!room) fetchRoom();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    // ─── Init Socket ──────────────────────────────────────────────────────────
    useEffect(() => {
        const sock = initSocket(id, user);
        return () => {
            disconnectSocket();
            clearRoom();
        };
    }, [id, user]);

    // ─── Participants & Screen Share updates ──────────────────────────────────
    useEffect(() => {
        if (!socket) return;

        const onParticipants = (list) => setParticipants(list);

        const onShareStarted = ({ userId }) => {
            if (userId !== user._id) {
                setIsScreenSharing(true);
                setIsSharer(false);
            }
        };

        const onShareStopped = () => {
            setIsScreenSharing(false);
            setIsSharer(false);
        };

        socket.on('participants_update', onParticipants);
        socket.on('screen_share_started', onShareStarted);
        socket.on('screen_share_stopped', onShareStopped);

        return () => {
            socket.off('participants_update', onParticipants);
            socket.off('screen_share_started', onShareStarted);
            socket.off('screen_share_stopped', onShareStopped);
        };
    }, [socket, user._id]);

    // ─── Handlers ─────────────────────────────────────────────────────────────
    const handleCopyLink = () => {
        navigator.clipboard.writeText(id);
        // Show a quick toast
        const toast = document.createElement('div');
        toast.innerText = '✔ Room ID Copied!';
        toast.style.cssText = `
            position:fixed;bottom:30px;left:50%;transform:translateX(-50%);
            background:#10b981;color:white;padding:0.6rem 1.4rem;border-radius:20px;
            font-size:0.85rem;font-weight:600;z-index:9999;box-shadow:0 4px 20px rgba(16,185,129,0.4);
            animation:slideUp 0.3s ease;
        `;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2200);
    };

    const handleClear = () => {
        if (window.confirm('Clear the whiteboard for everyone?')) {
            setClearTrigger(prev => !prev);
        }
    };

    const handleExit = () => {
        navigate('/dashboard');
    };

    if (loading) return (
        <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: '100vh', background: 'var(--bg-color)', flexDirection: 'column', gap: '1rem'
        }}>
            <div style={{
                width: 40, height: 40, border: '3px solid var(--border)',
                borderTopColor: 'var(--primary)', borderRadius: '50%',
                animation: 'spin 0.8s linear infinite'
            }} />
            <span style={{ color: 'var(--text-muted)' }}>Loading Room…</span>
        </div>
    );

    if (error) return (
        <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: '100vh', color: 'var(--danger)', background: 'var(--bg-color)',
            flexDirection: 'column', gap: '0.5rem'
        }}>
            <span style={{ fontSize: '2rem' }}>⚠️</span>
            {error}
        </div>
    );

    return (
        <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', background: 'var(--bg-color)' }}>

            {/* ── Left Sidebar: Tools ───────────────────────────────────────── */}
            <aside style={{
                width: '72px',
                borderRight: '1px solid var(--border)',
                background: 'var(--surface)',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                padding: '1.25rem 0', gap: '0.5rem', zIndex: 20,
            }}>
                {/* Tool buttons */}
                {tools.map(t => (
                    <button
                        key={t.id}
                        onClick={() => setTool(t.id)}
                        title={t.label}
                        style={{
                            width: 44, height: 44, borderRadius: '12px',
                            background: tool === t.id
                                ? 'linear-gradient(135deg, var(--primary), #8b5cf6)'
                                : 'transparent',
                            color: tool === t.id ? 'white' : 'var(--text-muted)',
                            border: 'none', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            transition: 'all 0.2s',
                            boxShadow: tool === t.id ? '0 4px 12px rgba(99,102,241,0.4)' : 'none',
                        }}
                    >
                        {t.icon}
                    </button>
                ))}

                {/* Separator */}
                <div style={{ width: 36, height: 1, background: 'var(--border)', margin: '0.5rem 0' }} />

                {/* Actions */}
                <button onClick={() => window.performUndo?.()} title="Undo" style={iconBtnStyle}>
                    <Undo size={20} />
                </button>
                <button onClick={() => window.performRedo?.()} title="Redo" style={iconBtnStyle}>
                    <Redo size={20} />
                </button>
                <button onClick={handleClear} title="Clear Board" style={{ ...iconBtnStyle, color: 'var(--danger)' }}>
                    <Trash2 size={20} />
                </button>
                <button onClick={() => window.performSave?.()} title="Download PNG" style={iconBtnStyle}>
                    <Download size={20} />
                </button>

                <div style={{ flex: 1 }} />

                {/* Exit */}
                <button
                    onClick={handleExit}
                    title="Leave Room"
                    style={{
                        width: 44, height: 44, borderRadius: '12px',
                        background: 'rgba(239,68,68,0.1)',
                        color: 'var(--danger)',
                        border: 'none', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                >
                    <LogOut size={20} />
                </button>
            </aside>

            {/* ── Main Canvas Area ──────────────────────────────────────────── */}
            <main style={{ flex: 1, position: 'relative' }}>

                {/* Top: Room Info + Controls */}
                <div style={{
                    position: 'absolute', top: '1rem', left: '1rem', right: '1rem',
                    zIndex: 10, display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', pointerEvents: 'none',
                }}>
                    {/* Room name & ID */}
                    <div className="glass-panel" style={{
                        padding: '0.5rem 1rem', display: 'flex', alignItems: 'center',
                        gap: '0.75rem', pointerEvents: 'auto',
                    }}>
                        <Monitor size={16} color="var(--primary)" />
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{room?.name}</span>
                        <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            {room?.roomId}
                            <button onClick={handleCopyLink} title="Copy ID" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}>
                                <Copy size={13} />
                            </button>
                        </span>
                        <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Users size={13} /> {participants.length}
                        </span>
                    </div>

                    {/* Color + size + screen share */}
                    <div className="glass-panel" style={{
                        padding: '0.5rem 1rem', display: 'flex', alignItems: 'center',
                        gap: '0.75rem', pointerEvents: 'auto',
                    }}>
                        {/* Color palette */}
                        {tool !== 'eraser' && (
                            <>
                                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                                    {colors.map(c => (
                                        <button
                                            key={c}
                                            onClick={() => setColor(c)}
                                            style={{
                                                width: 22, height: 22, borderRadius: '50%',
                                                background: c,
                                                border: color === c ? '3px solid white' : '2px solid transparent',
                                                boxShadow: color === c ? `0 0 0 2px var(--primary), 0 0 8px ${c}` : 'none',
                                                cursor: 'pointer',
                                                transition: 'all 0.15s',
                                            }}
                                        />
                                    ))}
                                    <input
                                        type="color" value={color}
                                        onChange={(e) => setColor(e.target.value)}
                                        style={{ width: 24, height: 24, padding: 0, border: 'none', borderRadius: '50%', cursor: 'pointer', overflow: 'hidden', background: 'transparent' }}
                                        title="Custom Color"
                                    />
                                </div>
                                <div style={{ width: 1, height: 20, background: 'var(--border)' }} />
                            </>
                        )}

                        {/* Brush size */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                Size {size}
                            </span>
                            <input
                                type="range" min="1" max="20" value={size}
                                onChange={(e) => setSize(parseInt(e.target.value))}
                                style={{ width: '80px' }}
                            />
                        </div>

                        <div style={{ width: 1, height: 20, background: 'var(--border)' }} />

                        {/* Screen share button */}
                        <button
                            onClick={() => {
                                if (isScreenSharing && !isSharer) {
                                    alert('Someone else is already sharing their screen.');
                                    return;
                                }
                                setIsScreenSharing(prev => !prev);
                                setIsSharer(prev => !prev);
                            }}
                            className={isScreenSharing && isSharer ? 'btn btn-outline' : 'btn btn-primary'}
                            style={{ padding: '0.35rem 0.8rem', fontSize: '0.78rem', gap: '0.35rem' }}
                            disabled={isScreenSharing && !isSharer}
                        >
                            <ScreenShare size={15} />
                            {isScreenSharing && isSharer ? 'Stop Sharing' : 'Share Screen'}
                        </button>
                    </div>
                </div>

                {/* Screen Share Overlay */}
                {isScreenSharing && (
                    <ScreenShareViewer
                        roomId={id}
                        onStop={() => {
                            setIsScreenSharing(false);
                            setIsSharer(false);
                        }}
                        isSharer={isSharer}
                    />
                )}

                {/* Dot-grid background + Canvas */}
                <div style={{
                    width: '100%', height: '100%',
                    backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                    position: 'relative',
                }}>
                    <WhiteboardCanvas
                        roomId={id}
                        user={user}
                        tool={tool}
                        color={color}
                        size={size}
                        onClear={clearTrigger}
                    />
                </div>
            </main>

            {/* ── Right Sidebar: Chat ───────────────────────────────────────── */}
            <aside style={{
                width: '300px',
                borderLeft: '1px solid var(--border)',
                background: 'var(--surface)',
                zIndex: 20,
                display: 'flex',
                flexDirection: 'column',
            }}>
                {/* Participants header */}
                <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Participants
                        </span>
                        <span style={{
                            background: 'rgba(99,102,241,0.15)', color: 'var(--primary)',
                            fontSize: '0.72rem', fontWeight: 600, padding: '1px 8px', borderRadius: '12px'
                        }}>
                            {participants.length}
                        </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {participants.map((p, i) => (
                            <div key={p._id || i} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                {p.avatar
                                    ? <img src={p.avatar} alt={p.name} style={{ width: 26, height: 26, borderRadius: '50%', border: '2px solid var(--primary)' }} />
                                    : <div style={{
                                        width: 26, height: 26, borderRadius: '50%',
                                        background: 'linear-gradient(135deg, var(--primary), #8b5cf6)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        color: 'white', fontSize: '0.7rem', fontWeight: 700,
                                    }}>
                                        {p.name?.[0]?.toUpperCase()}
                                    </div>
                                }
                                <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                                    {p._id === user._id ? 'You' : p.name}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Chat */}
                <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <Chat roomId={id} />
                </div>
            </aside>
        </div>
    );
};

const iconBtnStyle = {
    width: 44, height: 44, borderRadius: '12px',
    background: 'transparent',
    color: 'var(--text-muted)',
    border: 'none', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.2s',
};

export default WhiteboardRoom;
