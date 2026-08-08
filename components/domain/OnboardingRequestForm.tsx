import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";

const INPUT_CLASS =
  "border border-outline-variant rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md bg-surface-bright";

// Ported from the initiate_onboarding mockup, minus Department (Decision #10)
// and plus Budget/Timeline/Scope Overview (Decision #8, fields the closure-gate
// detail view needs that the original intake form never collected).
export function OnboardingRequestForm({
  action,
  title,
}: {
  action: (formData: FormData) => void;
  title: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-md">
      <h2 className="text-h2 font-h2 text-on-surface mb-2">{title}</h2>

      <FormField label="Vendor Name" htmlFor="vendorName">
        <input
          id="vendorName"
          name="vendorName"
          placeholder="Enter vendor name"
          required
          className={INPUT_CLASS}
        />
      </FormField>
      <FormField label="RFP Number" htmlFor="rfpCode">
        <input
          id="rfpCode"
          name="rfpCode"
          placeholder="e.g. RFP-2024-001"
          required
          className={INPUT_CLASS}
        />
      </FormField>
      <FormField label="Contact Email" htmlFor="contactEmail">
        <input
          id="contactEmail"
          name="contactEmail"
          type="email"
          placeholder="vendor@example.com"
          required
          className={INPUT_CLASS}
        />
      </FormField>
      <FormField label="Proposed Budget" htmlFor="budget">
        <input id="budget" name="budget" placeholder="e.g. $120,000" className={INPUT_CLASS} />
      </FormField>
      <FormField label="Timeline" htmlFor="timeline">
        <input
          id="timeline"
          name="timeline"
          placeholder="e.g. Q1 2027"
          className={INPUT_CLASS}
        />
      </FormField>
      <FormField label="Scope Overview" htmlFor="scopeOverview">
        <textarea id="scopeOverview" name="scopeOverview" rows={3} className={INPUT_CLASS} />
      </FormField>

      <div className="pt-md mt-lg border-t border-outline-variant flex justify-end gap-md">
        <Button type="submit" variant="primary">
          Submit Request
        </Button>
      </div>
    </form>
  );
}
