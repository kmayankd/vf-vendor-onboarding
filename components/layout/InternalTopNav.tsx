import type { User } from "@/lib/types";
import { listNotificationsForUser } from "@/lib/store/index";
import { NotificationBell } from "@/components/ui/NotificationBell";
import { logoutInternalUser } from "@/lib/auth/session";

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function InternalTopNav({ user }: { user: User }) {
  const notifications = listNotificationsForUser(user.id);

  return (
    <header className="bg-surface-bright border-b border-outline-variant flex justify-between items-center w-full px-xl h-header_height sticky top-0 z-40">
      <h1 className="text-h2 font-h2 font-black text-primary hidden md:block">VendorFlow</h1>
      <div className="flex items-center gap-md ml-auto">
        <NotificationBell notifications={notifications} />
        <div className="flex items-center gap-sm">
          <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-label-md">
            {initials(user.name)}
          </div>
          <span className="text-body-sm font-body-sm text-on-surface-variant hidden lg:inline">
            {user.name}
          </span>
        </div>
        <form action={logoutInternalUser}>
          <button
            type="submit"
            className="text-label-md font-label-md text-on-surface-variant hover:text-primary transition-colors"
          >
            Switch user
          </button>
        </form>
      </div>
    </header>
  );
}
