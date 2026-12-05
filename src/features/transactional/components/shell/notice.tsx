import { cn } from "@/lib/utils";

export interface NoticeProps {
  title?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  tone?: "default" | "error";
  className?: string;
}

/**
 * The empty, unavailable and error states of Transactional, in the dashed box
 * the email log uses. `tone="error"` is the filled alert for something that
 * blocks sending (a suspension), not for an ordinary failed read.
 */
export function Notice({
  title,
  children,
  action,
  tone = "default",
  className,
}: NoticeProps) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        tone === "error"
          ? "rounded-xl border border-line-subtle bg-error-bg px-5 py-4 text-[13px] text-error"
          : "rounded-xl border border-dashed border-border px-6 py-10 text-center text-[13px] leading-relaxed text-ink-secondary",
        className
      )}
    >
      {title ? (
        <p
          className={cn("font-medium", tone === "default" && "text-foreground")}
        >
          {title}
        </p>
      ) : null}
      {children ? <div className="mt-1">{children}</div> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
