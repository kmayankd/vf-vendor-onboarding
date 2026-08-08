interface StepperProps {
  steps: string[];
  currentIndex: number; // index of the active step; earlier steps read as completed
}

export function Stepper({ steps, currentIndex }: StepperProps) {
  return (
    <div className="flex items-center justify-between relative">
      {steps.map((step, i) => {
        const isComplete = i < currentIndex;
        const isActive = i === currentIndex;
        return (
          <div key={step} className="flex-1 flex flex-col items-center gap-xs relative">
            {i > 0 && (
              <div
                className={`absolute right-1/2 top-3 h-[2px] w-full -z-10 ${
                  isComplete || isActive ? "bg-primary" : "bg-outline-variant"
                }`}
              />
            )}
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                isComplete
                  ? "bg-primary text-on-primary"
                  : isActive
                    ? "bg-primary text-on-primary"
                    : "bg-outline-variant text-on-surface-variant"
              }`}
            >
              {isComplete ? "✓" : i + 1}
            </div>
            <span className="text-label-md font-label-md text-on-surface-variant text-center">
              {step}
            </span>
          </div>
        );
      })}
    </div>
  );
}
