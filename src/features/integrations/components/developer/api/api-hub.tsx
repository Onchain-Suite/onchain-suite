import { CopyButton } from "@/components/common/copy-button";
import { FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";

import { Port } from "../board/board-canvas";
import { API_BASE_URL, AUTH_HEADER } from "@/integrations/data/api-reference";
import { HUB_IN, HUB_OUT } from "@/integrations/utils/board";

interface ConfigRowProps {
  label: string;
  value: string;
}

function ConfigRow({ label, value }: ConfigRowProps) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-muted/60 px-2.5 py-2">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <code className="font-mono text-xs break-all text-foreground">
          {value}
        </code>
      </span>
      <CopyButton value={value} label={`Copy ${label.toLowerCase()}`} />
    </div>
  );
}

/**
 * The middle of the API board: where every call goes and how it is
 * authenticated. Keys connect in on the left, resources fan out on the right.
 */
export function ApiHub() {
  return (
    <FramePanel fit className="relative self-center overflow-visible p-0">
      <Port id={HUB_IN} side="in" tone="primary" />
      <FrameHeader className="gap-0.5 border-b border-border">
        <FrameTitle className="tracking-tight">OnchainSuite API</FrameTitle>
        <p className="text-xs text-muted-foreground">
          REST over HTTPS. Responses come back as {"{ success, data }"}.
        </p>
      </FrameHeader>
      <div className="flex flex-col gap-2 p-3">
        <ConfigRow label="Base URL" value={API_BASE_URL} />
        <ConfigRow label="Auth header" value={AUTH_HEADER} />
        <p className="text-xs leading-relaxed text-muted-foreground">
          A <code className="font-mono">sk_test_</code> key dry-runs: nothing is
          sent or saved.
        </p>
      </div>
      <Port id={HUB_OUT} side="out" tone="muted" />
    </FramePanel>
  );
}
