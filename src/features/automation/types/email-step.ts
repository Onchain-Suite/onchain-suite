/** How the email is made. Kept on the step so the panel reopens on the same card. */
export type EmailSource = "write" | "saved" | "html";

export interface EmailStepValues {
  source: EmailSource | "";
  templateId: string;
  templateName: string;
  subject: string;
  previewText: string;
  /** Pasted HTML: the runtime sends `body` when there is no template. */
  body: string;
  sender: string;
}

/** A `type`, not an interface: it must be assignable to `Record<string, unknown>`. */
export type EmailStepPatch = {
  emailSource?: EmailSource | "";
  subject?: string;
  previewText?: string;
  body?: string;
  templateId?: string;
  templateName?: string;
};

/** One way of making an email, as the picker lists it. */
export interface EmailChoice {
  v: EmailSource;
  label: string;
  sub: string;
}
