import { create } from 'zustand';

export interface NotificationItem {
  id: number;
  tone: 'success' | 'error';
  title: string;
  message: string;
}

interface NotificationStoreState {
  notifications: NotificationItem[];
  addNotification: (notification: Omit<NotificationItem, 'id'>) => void;
  dismissNotification: (id: number) => void;
}

let notificationId = 0;

export const useNotificationStore = create<NotificationStoreState>((set) => ({
  notifications: [],
  addNotification: (notification) => {
    notificationId += 1;
    const id = notificationId;
    set((state) => ({
      notifications: [...state.notifications.slice(-3), { ...notification, id }],
    }));
    globalThis.setTimeout(() => {
      set((state) => ({
        notifications: state.notifications.filter((item) => item.id !== id),
      }));
    }, 5000);
  },
  dismissNotification: (id) => set((state) => ({
    notifications: state.notifications.filter((item) => item.id !== id),
  })),
}));
