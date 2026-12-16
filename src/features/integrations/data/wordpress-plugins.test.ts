import { describe, expect, it } from "vitest";

import {
  WORDPRESS_GENERAL_TIPS,
  WORDPRESS_KEY_HEADER,
  WORDPRESS_PLUGINS,
} from "./wordpress-plugins";

const EM_DASH = String.fromCharCode(0x2014);
const guide = (id: string) => WORDPRESS_PLUGINS.find((p) => p.id === id);

describe("WordPress plugin guides", () => {
  it("covers the six plugins API.md documents, once each", () => {
    expect(WORDPRESS_PLUGINS.map((p) => p.name)).toEqual([
      "WPForms",
      "Gravity Forms",
      "Contact Form 7",
      "Elementor Pro",
      "Fluent Forms",
      "Formidable",
    ]);
    const ids = WORDPRESS_PLUGINS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("says where the URL and the key go for every plugin", () => {
    for (const p of WORDPRESS_PLUGINS) {
      const text = p.steps.join(" ");
      expect(text).toMatch(/URL/);
      expect(text).toMatch(/key/);
      expect(p.requires.length).toBeGreaterThan(0);
    }
  });

  it("sends the key as the header wherever the plugin can set one", () => {
    for (const id of [
      "wpforms",
      "gravity-forms",
      "contact-form-7",
      "fluent-forms",
    ]) {
      expect(guide(id)?.steps.join(" ")).toContain(WORDPRESS_KEY_HEADER);
    }
    expect(guide("formidable")?.steps.join(" ")).toMatch(/Basic Auth/);
  });

  it("warns that Elementor needs Advanced Data and shows the key in HTML", () => {
    const e = guide("elementor");
    expect(e?.steps.join(" ")).toMatch(/Hidden field with ID key/);
    const caveats = e?.caveats.join(" ") ?? "";
    expect(caveats).toMatch(/Advanced Data is required/);
    expect(caveats).toMatch(/visible in your page's HTML/);
  });

  it("asks for ?form= on the plugins that send no form id", () => {
    for (const p of WORDPRESS_PLUGINS.filter((x) => !x.sendsFormId)) {
      expect(p.steps.join(" ")).toContain("?form=");
    }
    expect(
      WORDPRESS_PLUGINS.filter((p) => !p.sendsFormId).map((p) => p.id)
    ).toEqual(["wpforms", "contact-form-7"]);
  });

  it("explains ?site= and the yes value for a newsletter box", () => {
    const tips = WORDPRESS_GENERAL_TIPS.join(" ");
    expect(tips).toContain("?site=");
    expect(tips).toMatch(/ticked value yes/);
  });

  it("never uses an em-dash", () => {
    expect(
      JSON.stringify([WORDPRESS_PLUGINS, WORDPRESS_GENERAL_TIPS])
    ).not.toContain(EM_DASH);
  });
});
