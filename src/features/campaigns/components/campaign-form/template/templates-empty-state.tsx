import { Attachment01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

interface TemplatesEmptyStateProps {
  title: string;
  description: string;
  onCreate?: () => void;
}

export function TemplatesEmptyState({
  title,
  description,
  onCreate,
}: TemplatesEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
      <Icon
        icon={Attachment01Icon}
        className="mx-auto h-8 w-8 text-muted-foreground"
      />
      <h3 className="mt-4 text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
      {onCreate ? (
        <div className="mt-6 flex w-full max-w-xs">
          <Button
            type="button"
            onClick={onCreate}
            className="w-full rounded-xl"
          >
            <Icon icon={PlusSignIcon} className="mr-2 h-4 w-4" />
            Create first template
          </Button>
        </div>
      ) : null}
    </div>
  );
}
