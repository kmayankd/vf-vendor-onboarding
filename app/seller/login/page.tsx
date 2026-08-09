import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { listUsersByRole } from "@/lib/store/index";
import { loginSellerWithCredentials } from "@/lib/auth/session";

const INPUT_CLASS =
  "border border-outline-variant rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md bg-surface-bright";

export default async function SellerLoginPage(props: PageProps<"/seller/login">) {
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const sellers = listUsersByRole("SELLER");

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-xl">
      <Card className="w-full max-w-[28rem] flex flex-col gap-lg">
        <div>
          <h1 className="text-h1 font-h1 text-on-surface">VF — Vendor sign in</h1>
          <p className="text-body-md font-body-md text-on-surface-variant mt-xs">
            Your account is created automatically when a buyer invites your company to
            an onboarding request. Once invited, sign in below.
          </p>
        </div>

        {error && (
          <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
            {error}
          </p>
        )}

        <form action={loginSellerWithCredentials} className="flex flex-col gap-md">
          <FormField label="Username" htmlFor="username">
            <input
              id="username"
              name="username"
              required
              autoFocus
              className={INPUT_CLASS}
            />
          </FormField>
          <FormField label="Password" htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              required
              className={INPUT_CLASS}
            />
          </FormField>
          <Button type="submit" variant="primary" className="w-full mt-sm">
            Sign in
          </Button>
        </form>

        {sellers.length > 0 && (
          <details className="text-body-sm font-body-sm text-on-surface-variant">
            <summary className="cursor-pointer select-none">Seeded vendor accounts (demo only)</summary>
            <ul className="mt-sm flex flex-col gap-xs">
              {sellers.map((s) => (
                <li key={s.id}>
                  {s.username} — {s.name} ({s.email})
                </li>
              ))}
            </ul>
            <p className="mt-sm">Password for every vendor account: VMSseller001</p>
          </details>
        )}
      </Card>
    </main>
  );
}
