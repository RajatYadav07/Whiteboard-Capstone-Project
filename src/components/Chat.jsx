import { useEffect, useRef, useState } from 'react';
import useAuthStore from '../store/useAuthStore';
import useSocketStore from '../store/useSocketStore';
import { Send, User } from 'lucide-react';

const Chat = ({ roomId }) => {
    const user = useAuthStore((state) => state.user);
    const socket = useSocketStore((state) => state.socket);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef(null);

    useEffect(() => {
        if (!socket) return;

        // Load previously persisted messages
        const onLoadMessages = (msgs) => {
            const formatted = msgs.map(m => ({
                ...m,
                sender: m.sender || { name: 'Unknown', _id: '' },
            }));
            setMessages(formatted);
        };

        const onReceiveMessage = (msgData) => {
            setMessages((prev) => [...prev, msgData]);
        };

        const onUserJoined = (data) => {
            setMessages((prev) => [
                ...prev,
                { type: 'system', text: data.message, timestamp: Date.now() },
            ]);
        };

        const onUserLeft = ({ user: leftUser }) => {
            setMessages((prev) => [
                ...prev,
                { type: 'system', text: `${leftUser.name} left the room`, timestamp: Date.now() },
            ]);
        };

        socket.on('load_messages', onLoadMessages);
        socket.on('receive_message', onReceiveMessage);
        socket.on('user_joined', onUserJoined);
        socket.on('user_left', onUserLeft);

        return () => {
            socket.off('load_messages', onLoadMessages);
            socket.off('receive_message', onReceiveMessage);
            socket.off('user_joined', onUserJoined);
            socket.off('user_left', onUserLeft);
        };
    }, [socket]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = (e) => {
        e.preventDefault();
        if (!input.trim() || !socket) return;

        const msgData = {
            roomId,
            sender: user,
            text: input.trim(),
            timestamp: Date.now(),
        };

        socket.emit('send_message', msgData);
        setInput('');
    };

    const formatTime = (ts) => {
        return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Chat Header */}
            <div style={{
                padding: '1rem 1.25rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'var(--surface)',
            }}>
                <div style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: '#10b981',
                    boxShadow: '0 0 6px #10b981',
                    animation: 'pulse-dot 2s infinite',
                }} />
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Live Chat</h3>
            </div>

            {/* Messages */}
            <div style={{
                flex: 1,
                overflowY: 'auto',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
            }}>
                {messages.length === 0 && (
                    <div style={{
                        textAlign: 'center',
                        color: 'var(--text-muted)',
                        fontSize: '0.8rem',
                        marginTop: '2rem',
                    }}>
                        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>💬</div>
                        <p>No messages yet. Say hi!</p>
                    </div>
                )}

                {messages.map((msg, idx) => {
                    if (msg.type === 'system') {
                        return (
                            <div key={idx} style={{
                                fontSize: '0.72rem',
                                color: 'var(--text-muted)',
                                textAlign: 'center',
                                margin: '0.5rem 0',
                                padding: '0.25rem 0.5rem',
                                background: 'var(--border)',
                                borderRadius: '20px',
                                alignSelf: 'center',
                            }}>
                                {msg.text}
                            </div>
                        );
                    }

                    const isOwn = msg.sender?._id === user._id;
                    return (
                        <div key={idx} style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: isOwn ? 'flex-end' : 'flex-start',
                            maxWidth: '90%',
                            alignSelf: isOwn ? 'flex-end' : 'flex-start',
                            gap: '2px',
                        }}>
                            {!isOwn && (
                                <span style={{
                                    fontSize: '0.7rem',
                                    color: 'var(--text-muted)',
                                    marginLeft: '8px',
                                    fontWeight: 500,
                                }}>
                                    {msg.sender?.name}
                                </span>
                            )}
                            <div style={{
                                background: isOwn
                                    ? 'linear-gradient(135deg, var(--primary), #8b5cf6)'
                                    : 'var(--border)',
                                color: isOwn ? 'white' : 'var(--text-main)',
                                padding: '0.5rem 0.85rem',
                                borderRadius: '14px',
                                borderBottomRightRadius: isOwn ? '3px' : '14px',
                                borderBottomLeftRadius: isOwn ? '14px' : '3px',
                                fontSize: '0.875rem',
                                wordBreak: 'break-word',
                                boxShadow: isOwn ? '0 2px 8px rgba(99,102,241,0.3)' : 'none',
                            }}>
                                {msg.text}
                            </div>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', paddingLeft: isOwn ? 0 : '8px', paddingRight: isOwn ? '4px' : 0 }}>
                                {formatTime(msg.timestamp)}
                            </span>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Chat Input */}
            <form onSubmit={sendMessage} style={{
                padding: '0.75rem 1rem',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                gap: '0.5rem',
                background: 'var(--surface)',
            }}>
                <input
                    type="text"
                    className="input-field"
                    placeholder="Type a message..."
                    style={{ flex: 1, fontSize: '0.85rem', padding: '0.6rem 0.9rem' }}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                />
                <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ padding: '0.6rem 0.9rem', borderRadius: '10px' }}
                    disabled={!input.trim()}
                >
                    <Send size={16} />
                </button>
            </form>
        </div>
    );
};

export default Chat;
