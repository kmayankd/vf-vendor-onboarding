import type { Notification } from "@/lib/types";

export function NotificationPanel({
  notifications,
}: {
  notifications: Notification[];
}) {
  return (
    <div className="absolute right-0 top-full mt-sm w-80 max-h-96 overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-md z-50">
      <div className="px-md py-sm border-b border-outline-variant">
        <h3 className="text-h3 font-h3 text-on-surface">Notifications</h3>
      </div>
      {notifications.length === 0 ? (
        <p className="px-md py-lg text-body-sm font-body-sm text-outline text-center">
          No notifications yet.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-outline-variant">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`px-md py-sm flex flex-col gap-xs ${n.readAt ? "" : "bg-primary-container/10"}`}
            >
              <p className="text-body-sm font-body-sm font-semibold text-on-surface">
                {n.subject}
              </p>
              <p className="text-body-sm font-body-sm text-on-surface-variant">{n.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
