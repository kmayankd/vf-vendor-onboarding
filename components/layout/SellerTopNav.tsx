import type { User } from "@/lib/types";
import { listNotificationsForUser } from "@/lib/store/index";
import { NotificationBell } from "@/components/ui/NotificationBell";
import { logoutSeller } from "@/lib/auth/session";

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function SellerTopNav({ seller, title }: { seller: User; title: string }) {
  const notifications = listNotificationsForUser(seller.id);

  return (
    <header className="h-header_height border-b border-outline-variant bg-surface flex items-center justify-between px-xl sticky top-0 z-10">
      <h2 className="text-h2 font-h2 font-black text-primary">{title}</h2>
      <div className="flex items-center gap-md">
        <NotificationBell notifications={notifications} />
        <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-label-md">
          {initials(seller.name)}
        </div>
        <form action={logoutSeller}>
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
