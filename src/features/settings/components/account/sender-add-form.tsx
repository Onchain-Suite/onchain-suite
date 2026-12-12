import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { ROSTER_FORM_CLASS } from "@/settings/constants/account-roster";
import type { SenderAddForm as SenderAddFormState } from "@/settings/hooks/use-sender-add-form";

interface SenderAddFormProps {
  form: SenderAddFormState;
}

export function SenderAddForm({ form }: SenderAddFormProps) {
  return (
    <form
      className={`${ROSTER_FORM_CLASS} sm:grid-cols-2`}
      onSubmit={(e) => {
        e.preventDefault();
        form.submit();
      }}
    >
      <Input
        value={form.draft.email}
        onChange={(e) => form.setEmail(e.target.value)}
        placeholder="hello@yourdomain.com"
        type="email"
      />
      <Input
        value={form.draft.name}
        onChange={(e) => form.setName(e.target.value)}
        placeholder="Display name (optional)"
      />
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={form.isPending}>
          {form.isPending ? "Adding…" : "Add sender"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={form.close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
