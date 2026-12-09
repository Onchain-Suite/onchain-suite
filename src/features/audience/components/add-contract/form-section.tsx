export interface FormSectionProps {
  step: number;
  title: string;
  description?: string;
  children: React.ReactNode;
}

/** A numbered section of the Add contract form. */
export function FormSection({
  step,
  title,
  description,
  children,
}: FormSectionProps) {
  return (
    <section
      className="flex flex-col gap-3"
      aria-labelledby={`add-contract-step-${step}`}
    >
      <div className="flex items-start gap-2.5">
        <span
          className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground"
          aria-hidden="true"
        >
          {step}
        </span>
        <div className="flex flex-col gap-0.5">
          <h3
            id={`add-contract-step-${step}`}
            className="text-sm font-semibold text-foreground"
          >
            {title}
          </h3>
          {description ? (
            <p className="text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="pl-7.5">{children}</div>
    </section>
  );
}
