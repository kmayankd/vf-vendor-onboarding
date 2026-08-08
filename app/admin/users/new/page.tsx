import { listUsersByRole } from "@/lib/store/index";
import { createUserAction } from "@/lib/actions/admin.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";

const INPUT_CLASS =
  "border border-outline-variant rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md bg-surface-bright";

export default async function NewUserPage(props: PageProps<"/admin/users/new">) {
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const hrManagers = listUsersByRole("HR_MANAGER");
  const legalManagers = listUsersByRole("LEGAL_MANAGER");

  return (
    <main className="p-xl flex justify-center">
      <Card className="w-full max-w-[36rem] flex flex-col gap-md">
        <h1 className="text-h1 font-h1 text-on-surface">New user</h1>

        {error && (
          <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
            {error}
          </p>
        )}

        <form action={createUserAction} className="flex flex-col gap-md">
          <FormField label="Name" htmlFor="name">
            <input id="name" name="name" required className={INPUT_CLASS} />
          </FormField>
          <FormField label="Email" htmlFor="email">
            <input id="email" name="email" type="email" required className={INPUT_CLASS} />
          </FormField>
          <FormField label="Username" htmlFor="username">
            <input id="username" name="username" required className={INPUT_CLASS} />
          </FormField>
          <FormField label="Role" htmlFor="role">
            <select id="role" name="role" required className={INPUT_CLASS}>
              <option value="SYSTEM_ADMIN">System Admin</option>
              <option value="PROCUREMENT_MANAGER">Procurement Manager</option>
              <option value="FINANCE_MANAGER">Finance Manager</option>
              <option value="HR_MANAGER">HR Manager</option>
              <option value="HR_OFFICER">HR Officer</option>
              <option value="LEGAL_MANAGER">Legal Manager</option>
              <option value="LEGAL_OFFICER">Legal Officer</option>
            </select>
          </FormField>
          <FormField
            label="Reports to (HR/Legal Officer only)"
            htmlFor="managerId"
            helperText="Ignored unless Role is HR Officer or Legal Officer."
          >
            <select id="managerId" name="managerId" className={INPUT_CLASS}>
              <option value="">— None —</option>
              {hrManagers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (HR Manager)
                </option>
              ))}
              {legalManagers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (Legal Manager)
                </option>
              ))}
            </select>
          </FormField>
          <div className="flex justify-end gap-md pt-sm">
            <Button type="submit" variant="primary">
              Create user
            </Button>
          </div>
        </form>
      </Card>
    </main>
  );
}
