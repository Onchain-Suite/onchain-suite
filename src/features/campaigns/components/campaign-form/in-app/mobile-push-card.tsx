interface MobilePushCardProps {
  title: string;
  body: string;
  accent: string;
  brandMark: string;
}

/** The OS-notification look used for the mobile-push placement preview. */
export function MobilePushCard({
  title,
  body,
  accent,
  brandMark,
}: MobilePushCardProps) {
  return (
    <div className="flex min-h-[240px] items-start justify-center rounded-xl border border-border bg-muted/40 p-4">
      <div className="w-full max-w-xs rounded-2xl border border-border bg-card p-3 shadow-lg">
        <div className="flex items-start gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-primary-foreground"
            style={{ backgroundColor: accent }}
          >
            {brandMark}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-sm font-semibold text-foreground">
                {title || "Notification title"}
              </span>
              <span className="shrink-0 text-[10px] text-muted-foreground">
                now
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {body || "Your message preview shows here."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
