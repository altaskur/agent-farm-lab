import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface NotificationState {
  message: string | null;
  type: 'success' | 'error' | 'info' | null;
  expiresInSeconds: number;
}

type NotificationStoreInterface = {
  notification: NotificationState;
  setShowNotification: (message: string, type: 'success' | 'error' | 'info') => void;
  clearNotification: () => void;
};

export const useNotificationStore = create<NotificationStoreInterface>()(
  devtools((set) => ({
    notification: {
      message: null,
      type: null,
      expiresInSeconds: 0,
    },
    setShowNotification: (message, type) => {
      set({
        notification: {
          message: message,
          type: type,
          expiresInSeconds: 5,
        },
      });
      setTimeout(() => {
        set({ notification: { message: null, type: null, expiresInSeconds: 0 } });
      }, 5000);
    },
    clearNotification: () => {
      set({ notification: { message: null, type: null, expiresInSeconds: 0 } });
    },
  }))
);