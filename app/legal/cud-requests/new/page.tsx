import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { listUsers } from "@/lib/store/index";
import { raiseLegalCUDRequestAction } from "@/lib/actions/legal.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";

const INPUT_CLASS =
  "border border-outline-variant rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md bg-surface-bright";

export default async function NewLegalCUDRequestPage(
  props: PageProps<"/legal/cud-requests/new">,
) {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const myOfficers = listUsers().filter(
    (u) => u.role === "LEGAL_OFFICER" && u.managerId === manager.id,
  );

  return (
    <main className="p-xl flex flex-col gap-lg items-center">
      {error && (
        <p className="w-full max-w-[36rem] text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
          {error}
        </p>
      )}

      <Card className="w-full max-w-[36rem] flex flex-col gap-md">
        <h1 className="text-h1 font-h1 text-on-surface">Request a new Legal Officer</h1>
        <form action={raiseLegalCUDRequestAction} className="flex flex-col gap-md">
          <input type="hidden" name="action" value="CREATE" />
          <FormField label="Name" htmlFor="c-name">
            <input id="c-name" name="name" required className={INPUT_CLASS} />
          </FormField>
          <FormField label="Email" htmlFor="c-email">
            <input id="c-email" name="email" type="email" required className={INPUT_CLASS} />
          </FormField>
          <FormField label="Username" htmlFor="c-username">
            <input id="c-username" name="username" required className={INPUT_CLASS} />
          </FormField>
          <FormField label="Reason" htmlFor="c-reason">
            <textarea id="c-reason" name="reason" rows={2} className={INPUT_CLASS} />
          </FormField>
          <div className="flex justify-end">
            <Button type="submit" variant="primary">
              Submit request
            </Button>
          </div>
        </form>
      </Card>

      {myOfficers.length > 0 && (
        <Card className="w-full max-w-[36rem] flex flex-col gap-md">
          <h2 className="text-h2 font-h2 text-on-surface">Update an existing officer</h2>
          <form action={raiseLegalCUDRequestAction} className="flex flex-col gap-md">
            <input type="hidden" name="action" value="UPDATE" />
            <FormField label="Officer" htmlFor="u-target">
              <select id="u-target" name="targetUserId" required className={INPUT_CLASS}>
                {myOfficers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="New name (optional)" htmlFor="u-name">
              <input id="u-name" name="name" className={INPUT_CLASS} />
            </FormField>
            <FormField label="New email (optional)" htmlFor="u-email">
              <input id="u-email" name="email" type="email" className={INPUT_CLASS} />
            </FormField>
            <FormField label="Reason" htmlFor="u-reason">
              <textarea id="u-reason" name="reason" rows={2} className={INPUT_CLASS} />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit" variant="primary">
                Submit request
              </Button>
            </div>
          </form>
        </Card>
      )}

      {myOfficers.length > 0 && (
        <Card className="w-full max-w-[36rem] flex flex-col gap-md">
          <h2 className="text-h2 font-h2 text-on-surface">Remove an officer</h2>
          <form action={raiseLegalCUDRequestAction} className="flex flex-col gap-md">
            <input type="hidden" name="action" value="DELETE" />
            <FormField label="Officer" htmlFor="d-target">
              <select id="d-target" name="targetUserId" required className={INPUT_CLASS}>
                {myOfficers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Reason" htmlFor="d-reason">
              <textarea id="d-reason" name="reason" rows={2} className={INPUT_CLASS} />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit" variant="danger">
                Submit request
              </Button>
            </div>
          </form>
        </Card>
      )}
    </main>
  );
}
