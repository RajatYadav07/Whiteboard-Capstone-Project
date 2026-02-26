import { useEffect, useRef, useState, useCallback } from 'react';
import useAuthStore from '../store/useAuthStore';
import useSocketStore from '../store/useSocketStore';
import { MonitorX, Wifi, WifiOff } from 'lucide-react';

const ICE_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
    ],
};

const ScreenShareViewer = ({ roomId, onStop, isSharer = false }) => {
    const user = useAuthStore((state) => state.user);
    const socket = useSocketStore((state) => state.socket);

    const videoRef = useRef(null);
    const peerRef = useRef(null);   // RTCPeerConnection

    const [isSharing, setIsSharing] = useState(false);
    const [viewingStream, setViewingStream] = useState(null); // remote stream
    const [sharerSocketId, setSharerSocketId] = useState(null);
    const [status, setStatus] = useState('Requesting screen…');

    // ─── Start sharing (this user is the sharer) ──────────────────────────────
    const startSharing = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: { cursor: 'always', width: { ideal: 1920 }, height: { ideal: 1080 } },
                audio: false,
            });

            setIsSharing(true);
            setStatus('Sharing your screen');

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }

            // Notify room
            if (socket) {
                socket.emit('start_screen_share', { roomId, userId: user._id });
            }

            // When user stops via browser controls
            stream.getVideoTracks()[0].onended = () => stopSharing(stream);

        } catch (err) {
            console.error('Screen share error:', err);
            onStop();
        }
    }, [socket, roomId, user]);

    // ─── Stop sharing ─────────────────────────────────────────────────────────
    const stopSharing = useCallback((stream) => {
        if (stream) stream.getTracks().forEach(t => t.stop());
        if (videoRef.current) videoRef.current.srcObject = null;
        if (peerRef.current) { peerRef.current.close(); peerRef.current = null; }
        setIsSharing(false);
        setViewingStream(null);
        if (socket) socket.emit('stop_screen_share', { roomId, userId: user._id });
        onStop();
    }, [socket, roomId, user, onStop]);

    // ─── WebRTC: create peer + offer to first viewer ──────────────────────────
    const createAnswerPeer = useCallback(async (offer, fromSocketId) => {
        if (peerRef.current) peerRef.current.close();

        const peer = new RTCPeerConnection(ICE_SERVERS);
        peerRef.current = peer;

        peer.onicecandidate = ({ candidate }) => {
            if (candidate && socket) {
                socket.emit('webrtc_ice_candidate', {
                    roomId, candidate, to: fromSocketId,
                });
            }
        };

        peer.ontrack = (ev) => {
            const [remoteStream] = ev.streams;
            setViewingStream(remoteStream);
            if (videoRef.current) videoRef.current.srcObject = remoteStream;
            setIsSharing(true);
            setStatus('Viewing shared screen');
        };

        await peer.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        if (socket) {
            socket.emit('webrtc_answer', { roomId, answer, to: fromSocketId });
        }
    }, [socket, roomId]);

    // ─── Socket: respond to screen_share_started (viewer side) ───────────────
    useEffect(() => {
        if (!socket) return;

        const onShareStarted = async ({ userId, socketId }) => {
            if (userId === user._id) return; // ignore own events
            setSharerSocketId(socketId);
            setStatus('Receiving stream…');

            // Create peer as viewer; wait for offer
        };

        const onOffer = async ({ offer, from }) => {
            setSharerSocketId(from);
            await createAnswerPeer(offer, from);
        };

        const onAnswer = async ({ answer }) => {
            if (peerRef.current) {
                await peerRef.current.setRemoteDescription(new RTCSessionDescription(answer));
            }
        };

        const onIceCandidate = async ({ candidate }) => {
            if (peerRef.current && candidate) {
                try {
                    await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
                } catch (e) {
                    console.error('ICE error:', e);
                }
            }
        };

        const onShareStopped = () => {
            if (viewingStream) viewingStream.getTracks().forEach(t => t.stop());
            setViewingStream(null);
            setIsSharing(false);
            onStop();
        };

        socket.on('screen_share_started', onShareStarted);
        socket.on('webrtc_offer', onOffer);
        socket.on('webrtc_answer', onAnswer);
        socket.on('webrtc_ice_candidate', onIceCandidate);
        socket.on('screen_share_stopped', onShareStopped);

        return () => {
            socket.off('screen_share_started', onShareStarted);
            socket.off('webrtc_offer', onOffer);
            socket.off('webrtc_answer', onAnswer);
            socket.off('webrtc_ice_candidate', onIceCandidate);
            socket.off('screen_share_stopped', onShareStopped);
        };
    }, [socket, createAnswerPeer, viewingStream, onStop, user]);

    // ─── Auto-start ONLY if this user is the sharer ───────────────────────────
    useEffect(() => {
        if (isSharer) {
            startSharing();
        }
        return () => {
            if (peerRef.current) { peerRef.current.close(); peerRef.current = null; }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isSharer]);

    if (!isSharing) return null;

    return (
        <div style={{
            position: 'absolute',
            bottom: '1.5rem',
            right: '1.5rem',
            width: '320px',
            background: '#0f172a',
            borderRadius: '16px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            overflow: 'hidden',
            zIndex: 100,
            border: '1px solid rgba(255,255,255,0.1)',
            animation: 'slideUp 0.3s ease',
        }}>
            {/* Header */}
            <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0.6rem 0.8rem',
                background: 'rgba(255,255,255,0.05)',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                        width: 8, height: 8, borderRadius: '50%', background: '#ef4444',
                        animation: 'pulse-dot 1.5s infinite',
                    }} />
                    <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>
                        {status}
                    </span>
                </div>
                <button
                    onClick={() => stopSharing(viewingStream || null)}
                    style={{
                        background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.3)',
                        color: '#ef4444', cursor: 'pointer', borderRadius: '8px',
                        padding: '0.25rem 0.5rem',
                        display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem',
                    }}
                    title="Stop"
                >
                    <MonitorX size={14} /> Stop
                </button>
            </div>

            {/* Video */}
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', display: 'block', maxHeight: '220px', objectFit: 'contain' }}
            />
        </div>
    );
};

export default ScreenShareViewer;
