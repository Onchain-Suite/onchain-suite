/**
 * Where a lead capture source's leads go, shared by Meta Lead Ads (per lead
 * form) and Calendly (every booking, and per event type). Mirrors
 * onchain-backend `lead-capture/contracts/lead-routing.contract.ts`
 * (onchain-backend PR 1216, 2026-12-15). Types only.
 */

/** The PUT body of every lead routing rule. Same shape as Google Lead Ads'
 *  form routing: at most 20 tags, each up to 64 characters with no commas,
 *  and `listId` a list (segment id) of this workspace, or null for none. */
export interface LeadRoutingBody {
  listId: string | null;
  tags: string[];
}

/** Whether a lead from a Meta lead form counts as a marketing opt-in
 *  (`lead_capture_forms.consent_mode`, API.md 2026-12-15):
 *  - `checkbox` (also what null means, the default): only when a ticked box
 *    on the form clearly asks for marketing.
 *  - `every_submission`: the workspace owner declares the form itself a
 *    sign-up form, so every lead from it is recorded as an opt-in.
 *  Without consent a new contact is held pending (`no_marketing_consent`):
 *  not mailable until they confirm. */
export type LeadConsentMode = "checkbox" | "every_submission";

/** A form's routing as Acuity and WordPress return it, the default included
 *  (onchain-backend `lead-capture/contracts/lead-capture.contract.ts`,
 *  PR 1217). `consentMode` null on a form or appointment type means
 *  inherit the workspace default; null on the default means `checkbox`. */
export interface LeadRoutingView extends LeadRoutingBody {
  consentMode: LeadConsentMode | null;
}

/** The PUT body of an Acuity or WordPress routing rule (`PutLeadFormDto`).
 *  `consentMode` absent leaves the stored mode as it is; null means
 *  inherit. */
export interface LeadFormBody extends LeadRoutingBody {
  consentMode?: LeadConsentMode | null;
}

/** `DELETE /organization/integrations/meta-lead-ads` and `.../calendly`. */
export interface LeadCaptureDeleted {
  ok: true;
}
