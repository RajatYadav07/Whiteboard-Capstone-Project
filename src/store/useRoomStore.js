import { create } from 'zustand';

const useRoomStore = create((set) => ({
    currentRoom: null,
    setRoom: (roomData) => set({ currentRoom: roomData }),
    clearRoom: () => set({ currentRoom: null }),
}));

export default useRoomStore;
