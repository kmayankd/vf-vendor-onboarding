import { Card } from "@/components/ui/Card";
import { OnboardingRequestForm } from "@/components/domain/OnboardingRequestForm";
import { createProcurementOnboardingRequestAction } from "@/lib/actions/procurement.actions";

export default async function NewProcurementRequestPage(
  props: PageProps<"/procurement/requests/new">,
) {
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <main className="p-xl flex justify-center">
      <Card className="w-full max-w-[42rem]">
        <p className="text-body-sm font-body-sm text-on-surface-variant mb-md">
          Direct-create fallback — use when Finance Manager is unavailable. This
          self-approves immediately and sends the invite (Decision #18).
        </p>
        {error && (
          <p className="mb-md text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
            {error}
          </p>
        )}
        <OnboardingRequestForm
          action={createProcurementOnboardingRequestAction}
          title="Initiate Vendor Onboarding"
        />
      </Card>
    </main>
  );
}
