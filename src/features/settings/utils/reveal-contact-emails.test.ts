import { describe, expect, it } from "vitest";

import {
  revealToastMessage,
  withRevealContactEmails,
} from "./reveal-contact-emails";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

const settings = (
  over: Partial<ProjectSettingsFormData>
): ProjectSettingsFormData => over as ProjectSettingsFormData;

describe("withRevealContactEmails", () => {
  it("uses the saved settings when nothing was cached", () => {
    const saved = settings({ revealContactEmails: false });
    expect(withRevealContactEmails(undefined, saved)).toBe(saved);
  });

  it("changes only the flag on the cached settings", () => {
    const cached = settings({
      revealContactEmails: true,
      name: "Acme",
    } as Partial<ProjectSettingsFormData>);
    const next = withRevealContactEmails(
      cached,
      settings({ revealContactEmails: false })
    );
    expect(next).toEqual({ ...cached, revealContactEmails: false });
    expect(cached.revealContactEmails).toBe(true);
  });

  it("carries an absent saved flag through as undefined", () => {
    const next = withRevealContactEmails(
      settings({ revealContactEmails: true }),
      settings({})
    );
    expect(next.revealContactEmails).toBeUndefined();
  });
});

describe("revealToastMessage", () => {
  it("says visible for true and hidden otherwise", () => {
    expect(revealToastMessage(true)).toMatch(/visible/);
    expect(revealToastMessage(false)).toMatch(/hidden/);
    expect(revealToastMessage(undefined)).toMatch(/hidden/);
  });
});
