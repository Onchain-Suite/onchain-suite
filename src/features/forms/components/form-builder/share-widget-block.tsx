import { Upload04Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { EmbedSnippet } from "../embed-snippet";

interface ShareWidgetBlockProps {
  publicUrl: string;
  embedCode: string;
  submitUrl: string;
  onCopy: () => void;
}

export function ShareWidgetBlock({
  publicUrl,
  embedCode,
  submitUrl,
  onCopy,
}: ShareWidgetBlockProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>Public form link</Label>
        <div className="flex gap-2">
          <Input readOnly value={publicUrl} className="font-mono text-sm" />
          <Button variant="outline" onClick={onCopy}>
            Copy
          </Button>
          <Button variant="outline" asChild>
            <a href={publicUrl} target="_blank" rel="noreferrer">
              <Icon icon={Upload04Icon} className="size-4" />
              Open
            </a>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Share this link, or embed the snippet below on your site.
        </p>
      </div>
      <EmbedSnippet embedCode={embedCode} submitUrl={submitUrl} />
    </div>
  );
}
