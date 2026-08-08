import { getCurrentSeller } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getVendor } from "@/lib/store/index";
import { SellerSidebar } from "@/components/layout/SellerSidebar";
import { SellerTopNav } from "@/components/layout/SellerTopNav";

export default async function SellerPortalLayout({
  children,
}: LayoutProps<"/seller">) {
  const seller = requireRole(await getCurrentSeller(), ["SELLER"]);
  const vendor = seller.vendorId ? getVendor(seller.vendorId) : undefined;

  return (
    <>
      <SellerSidebar vendor={vendor} />
      <div className="ml-sidebar_width min-h-screen">
        <SellerTopNav seller={seller} title="Onboarding Progress" />
        {children}
      </div>
    </>
  );
}
