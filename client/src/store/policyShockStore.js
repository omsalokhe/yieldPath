import { create } from 'zustand';
import { io } from 'socket.io-client';
import { vibrate, flashScreen, HapticPatterns } from '../utils/haptics';

export const usePolicyShockStore = create((set, get) => ({
  socket: null,
  shockAlert: null,
  shockHistory: [],

  init: (farmerId) => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionDelay: 2000,
      reconnectionAttempts: Infinity,
    });

    socket.on('connect', () => {
      socket.emit('subscribe_farmer', farmerId);
      console.log('[Socket] Connected & subscribed');
    });

    socket.on('policy_shock', (shockData) => {
      set((state) => ({
        shockAlert: shockData,
        shockHistory: [shockData, ...state.shockHistory].slice(0, 10),
      }));

      // Haptic + visual feedback
      vibrate(HapticPatterns.POLICY_SHOCK);
      flashScreen('#ef4444');

      // Push notification via ServiceWorker
      if ('serviceWorker' in navigator && 'Notification' in window) {
        Notification.requestPermission().then((perm) => {
          if (perm === 'granted') {
            navigator.serviceWorker.ready.then((reg) => {
              reg.showNotification('⚠️ नीति अलर्ट — YieldPath', {
                body: shockData.message_hi || shockData.message_en,
                icon: '/vite.svg',
                vibrate: [200, 100, 200],
                tag: 'policy-shock',
              });
            });
          }
        });
      }
    });

    socket.on('policy_shock_catchup', (shockData) => {
      set((state) => ({
        shockHistory: [shockData, ...state.shockHistory].slice(0, 10),
      }));
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected');
    });

    set({ socket });
  },

  clearShock: () => set({ shockAlert: null }),

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null });
    }
  },
}));
