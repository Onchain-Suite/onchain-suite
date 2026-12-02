import type {
  ProtocolTemplate,
  TemplateStep,
} from "@/features/automation/data/protocol-templates";

/*
 * Which templates this backend can actually run.
 *
 * A wait-for-event step (`wait_for`) waits on the app's own custom events
 * (`passport_completed`). A backend older than v2.5 only wakes a wait on its
 * four built-in events, so a journey built from such a template would park
 * every contact at that wait and never move them on, with nothing to say
 * why. Those templates are left out of the gallery until the backend reads
 * custom events in waits (the same `GET /contact-fields` check the builder
 * uses everywhere else).
 */

const hasWaitForEvent = (steps: readonly TemplateStep[]): boolean =>
  steps.some((s) =>
    s.kind === "wait_for"
      ? true
      : s.kind === "branch"
        ? hasWaitForEvent(s.yes) || hasWaitForEvent(s.no)
        : false
  );

/** True when the template needs a v2.5 backend to run. */
export const templateNeedsLatestBackend = (
  template: ProtocolTemplate
): boolean => hasWaitForEvent(template.steps);

/** The templates to offer, given whether the backend is v2.5 or later. */
export const templatesForBackend = (
  templates: readonly ProtocolTemplate[],
  supportsConditions: boolean
): ProtocolTemplate[] =>
  supportsConditions
    ? [...templates]
    : templates.filter((t) => !templateNeedsLatestBackend(t));
