"use client";

import { Switch } from "@/components/ui/switch";

import { SettingsLoadError } from "../account/form-parts/settings-load-error";
import { SettingsCard } from "../settings-card";
import { useRevealContactEmails } from "@/settings/hooks/use-reveal-contact-emails";

const ContactEmailVisibilityCard = () => {
  const { status, reveal, disabled, setReveal, retry } =
    useRevealContactEmails();

  return (
    <SettingsCard
      title="Contact email visibility"
      description="Show contact email addresses in the dashboard for this workspace"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          On by default: contact email addresses are shown in the dashboard.
          Turn this off for a privacy-first / ZK audience to keep addresses
          hidden - the dashboard then shows &quot;-&quot; so your operators can
          message contacts without seeing who they are. Emails are encrypted at
          rest either way; this only controls what the dashboard displays.
        </p>
        <Switch
          checked={reveal === true}
          disabled={disabled}
          aria-busy={status === "loading" ? true : undefined}
          onCheckedChange={setReveal}
          aria-label="Reveal contact emails in the dashboard"
        />
      </div>
      {status === "error" ? (
        <div className="mt-4">
          <SettingsLoadError
            message="Couldn't load the contact email setting."
            onRetry={retry}
          />
        </div>
      ) : null}
    </SettingsCard>
  );
};

export default ContactEmailVisibilityCard;
