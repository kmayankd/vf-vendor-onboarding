import Link from "next/link";
import type { Vendor } from "@/lib/types";

export function SellerSidebar({ vendor }: { vendor?: Vendor }) {
  return (
    <aside className="w-sidebar_width h-screen fixed left-0 top-0 bg-surface-container border-r border-outline-variant flex flex-col py-lg z-20">
      <div className="px-lg pb-xl border-b border-outline-variant/30 mb-lg flex items-center gap-md">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-h3 flex-shrink-0">
          {vendor?.name.slice(0, 1).toUpperCase() ?? "V"}
        </div>
        <div>
          <h1 className="text-h3 font-h3 text-on-surface">Vendor Portal</h1>
          <p className="text-label-md font-label-md text-on-surface-variant font-normal">
            External Access
          </p>
        </div>
      </div>
      <nav className="flex-1 flex flex-col gap-sm">
        <Link
          href="/seller"
          className="flex items-center gap-md px-md py-sm text-primary font-bold border-l-4 border-primary bg-primary-container/10 transition-colors"
        >
          <span className="material-symbols-outlined">cloud_upload</span>
          <span className="text-label-md font-label-md">Upload Documents</span>
        </Link>
      </nav>
      {vendor && (
        <div className="mt-auto px-lg pt-lg border-t border-outline-variant/30">
          <div className="text-label-md font-label-md text-on-surface-variant">
            {vendor.name}
          </div>
        </div>
      )}
    </aside>
  );
}
