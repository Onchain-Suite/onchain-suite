import { memo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  EMPTY_TEST_PUSH_DRAFT,
  type TestPushDraft,
} from "@/settings/utils/inapp-settings-format";

interface TestPushPanelProps {
  isSending: boolean;
  onSend: (draft: TestPushDraft, onSuccess: () => void) => void;
}

interface DraftFieldProps {
  label: string;
  placeholder: string;
  value: string;
  className?: string;
  onChange: (value: string) => void;
}

const DraftField = ({
  label,
  placeholder,
  value,
  className,
  onChange,
}: DraftFieldProps) => (
  <div className={className ?? "space-y-2"}>
    <Label className="text-sm font-medium text-foreground">{label}</Label>
    <Input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-10"
    />
  </div>
);

const TestPushPanel = memo(function TestPushPanel({
  isSending,
  onSend,
}: TestPushPanelProps) {
  const [draft, setDraft] = useState<TestPushDraft>(EMPTY_TEST_PUSH_DRAFT);
  const set = (key: keyof TestPushDraft) => (value: string) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
      <form
        className="grid gap-4 lg:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          onSend(draft, () => setDraft(EMPTY_TEST_PUSH_DRAFT));
        }}
      >
        <DraftField
          label="Wallet address"
          placeholder="0x…"
          value={draft.walletAddress}
          onChange={set("walletAddress")}
        />
        <DraftField
          label="Title"
          placeholder="New notification"
          value={draft.title}
          onChange={set("title")}
        />
        <DraftField
          label="Body"
          placeholder="Hello from OnchainSuite"
          value={draft.body}
          className="space-y-2 lg:col-span-2"
          onChange={set("body")}
        />
        <DraftField
          label="CTA label (optional)"
          placeholder="View"
          value={draft.ctaLabel}
          onChange={set("ctaLabel")}
        />
        <DraftField
          label="CTA URL (optional)"
          placeholder="https://…"
          value={draft.ctaUrl}
          onChange={set("ctaUrl")}
        />
        <div className="lg:col-span-2">
          <Button
            type="submit"
            className="h-10 w-full sm:w-auto sm:px-6"
            disabled={isSending}
          >
            Send test push
          </Button>
        </div>
      </form>
    </div>
  );
});

export default TestPushPanel;
