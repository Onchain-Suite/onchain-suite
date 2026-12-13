import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * `SettingsCard` is defined here; the other cards' building blocks live in
 * `./card-parts/` and are re-exported so every existing import keeps working.
 */
export {
  DefinitionGrid,
  type DefinitionGridProps,
} from "./card-parts/definition-grid";
export {
  SettingsStepper,
  type SettingsStepperProps,
} from "./card-parts/settings-stepper";
export { StatTile, type StatTileProps } from "./card-parts/stat-tile";
export { StatusPill, type StatusPillProps } from "./card-parts/status-pill";
export { UsageMeter, type UsageMeterProps } from "./card-parts/usage-meter";

/**
 * Flat "reference-match" settings card: a bordered surface with a header row
 * (title + description on the left, an optional action on the right), then an
 * optional divided body. Non-collapsible on purpose - the reference lays every
 * section out flat, unlike the collapsible {@link SettingsSectionCard}.
 */
interface SettingsCardProps {
  title: string;
  description?: string;
  /** Right-aligned control in the header (Edit / Add / Manage buttons). */
  action?: ReactNode;
  children?: ReactNode;
  /** DOM id so a deep link can scroll to this section. */
  id?: string;
  className?: string;
  bodyClassName?: string;
  /**
   * Exclude this card from Databuddy session replay (`data-replay-block`). Set
   * it on any card that shows personal data - account details, payment info -
   * so the whole card is left out of recordings.
   */
  replayBlock?: boolean;
}

export function SettingsCard({
  title,
  description,
  action,
  children,
  id,
  className,
  bodyClassName,
  replayBlock,
}: SettingsCardProps) {
  return (
    <section
      id={id}
      data-replay-block={replayBlock ? "" : undefined}
      className={cn(
        "rounded-2xl border border-border/60 bg-card/60 shadow-sm",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {children !== null && children !== undefined ? (
        <div
          className={cn(
            "border-t border-border/50 px-5 py-5 sm:px-6",
            bodyClassName
          )}
        >
          {children}
        </div>
      ) : null}
    </section>
  );
}
