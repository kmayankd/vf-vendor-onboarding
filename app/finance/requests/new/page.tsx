import { Card } from "@/components/ui/Card";
import { OnboardingRequestForm } from "@/components/domain/OnboardingRequestForm";
import { createFinanceOnboardingRequestAction } from "@/lib/actions/finance.actions";

export default async function NewFinanceRequestPage(
  props: PageProps<"/finance/requests/new">,
) {
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <main className="p-xl flex justify-center">
      <Card className="w-full max-w-[42rem]">
        {error && (
          <p className="mb-md text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
            {error}
          </p>
        )}
        <OnboardingRequestForm
          action={createFinanceOnboardingRequestAction}
          title="Initiate Vendor Onboarding"
        />
      </Card>
    </main>
  );
}
