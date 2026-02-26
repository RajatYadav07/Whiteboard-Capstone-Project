import { create } from 'zustand';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const useSocketStore = create((set, get) => ({
    socket: null,

    initSocket: (roomId, user) => {
        // Prevent duplicate connections
        if (get().socket?.connected) return get().socket;

        const socket = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
        });

        socket.on('connect', () => {
            socket.emit('join_room', { roomId, user });
        });

        set({ socket });
        return socket;
    },

    disconnectSocket: () => {
        const { socket } = get();
        if (socket) {
            socket.disconnect();
            set({ socket: null });
        }
    },
}));

export default useSocketStore;
