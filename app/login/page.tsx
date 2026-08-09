import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { listUsers } from "@/lib/store/index";
import { loginWithCredentials } from "@/lib/auth/session";

const INPUT_CLASS =
  "border border-outline-variant rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md bg-surface-bright";

export default async function LoginPage(props: PageProps<"/login">) {
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const internalUsers = listUsers().filter((u) => u.role !== "SELLER");

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-xl">
      <Card className="w-full max-w-[28rem] flex flex-col gap-lg">
        <div>
          <h1 className="text-h1 font-h1 text-on-surface">VF — Internal sign in</h1>
          <p className="text-body-md font-body-md text-on-surface-variant mt-xs">
            Sellers use the separate <span className="font-semibold">/seller/login</span> page.
          </p>
        </div>

        {error && (
          <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
            {error}
          </p>
        )}

        <form action={loginWithCredentials} className="flex flex-col gap-md">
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

        <details className="text-body-sm font-body-sm text-on-surface-variant">
          <summary className="cursor-pointer select-none">Seeded accounts (demo only)</summary>
          <ul className="mt-sm flex flex-col gap-xs">
            {internalUsers.map((u) => (
              <li key={u.id}>
                {u.username} — {u.name} ({u.role.replaceAll("_", " ")})
              </li>
            ))}
          </ul>
          <p className="mt-sm">Password for every internal account: VMSpwd001</p>
        </details>
      </Card>
    </main>
  );
}
