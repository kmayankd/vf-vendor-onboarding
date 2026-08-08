import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { listUsersByRole } from "@/lib/store/index";
import { loginAsSeller } from "@/lib/auth/session";

export default function SellerLoginPage() {
  const sellers = listUsersByRole("SELLER");

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-xl">
      <Card className="w-full max-w-[32rem] flex flex-col gap-md">
        <h1 className="text-h1 font-h1 text-on-surface">VF — Vendor sign in</h1>
        <p className="text-body-md font-body-md text-on-surface-variant">
          Your account is created automatically when a buyer invites your company to
          an onboarding request (Decision #2). Once invited, log in below.
        </p>

        {sellers.length === 0 ? (
          <p className="text-body-sm font-body-sm text-outline">
            No vendor accounts exist yet — this appears once an onboarding
            invitation has been sent (added in PR6/PR7).
          </p>
        ) : (
          <div className="flex flex-col gap-sm">
            {sellers.map((seller) => (
              <form key={seller.id} action={loginAsSeller.bind(null, seller.id)}>
                <Button type="submit" variant="secondary" className="w-full">
                  Log in as {seller.name} ({seller.email})
                </Button>
              </form>
            ))}
          </div>
        )}
      </Card>
    </main>
  );
}
