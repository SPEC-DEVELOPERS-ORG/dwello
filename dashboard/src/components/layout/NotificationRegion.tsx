import { CheckCircle2, X, AlertCircle } from 'lucide-react';
import { useNotificationStore } from '../../stores/notification-store.ts';

export function NotificationRegion() {
  const notifications = useNotificationStore((state) => state.notifications);
  const dismiss = useNotificationStore((state) => state.dismissNotification);

  if (notifications.length === 0) return null;

  return (
    <div
      className="fixed right-4 top-20 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`flex items-start gap-3 rounded-lg border bg-white p-4 shadow-lg ${
            notification.tone === 'success'
              ? 'border-[#C9D7CB]'
              : 'border-red-200'
          }`}
          role={notification.tone === 'error' ? 'alert' : 'status'}
        >
          {notification.tone === 'success'
            ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#2F654D]" aria-hidden="true" />
            : <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#17211D]">{notification.title}</p>
            <p className="mt-1 text-xs leading-5 text-[#68736D]">{notification.message}</p>
          </div>
          <button
            type="button"
            onClick={() => dismiss(notification.id)}
            className="grid size-8 shrink-0 place-items-center rounded-md text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
            aria-label="Dismiss notification"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
