"use client";

import { useState } from "react";
import type { Notification } from "@/lib/types";
import { NotificationPanel } from "@/components/ui/NotificationPanel";

export function NotificationBell({
  notifications,
}: {
  notifications: Notification[];
}) {
  const [open, setOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 text-on-surface-variant hover:bg-surface-container-low transition-colors rounded-full"
        aria-label="Notifications"
      >
        <span className="material-symbols-outlined">notifications</span>
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-error text-on-error text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
            {unreadCount}
          </span>
        )}
      </button>
      {open && <NotificationPanel notifications={notifications} />}
    </div>
  );
}
