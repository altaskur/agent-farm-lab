import { useNotificationStore } from '../../store/useNotificationStore';

export const NotificationDisplay = () => {
  const { notification } = useNotificationStore();

  if (!notification.message) return null;

  const colorMap = {
    success: 'bg-emerald-500/90 border-emerald-400',
    error: 'bg-red-500/90 border-red-400',
    info: 'bg-blue-500/90 border-blue-400',
  };

  const colors = colorMap[notification.type ?? 'info'];

  return (
    <div className={`absolute top-5 left-1/2 -translate-x-1/2 px-5 py-3 rounded-xl border text-white font-bold text-sm shadow-2xl backdrop-blur-md pointer-events-none select-none transition-all ${colors}`}>
      {notification.message}
    </div>
  );
};
