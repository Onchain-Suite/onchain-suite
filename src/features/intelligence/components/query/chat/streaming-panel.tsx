import { ThinkingTimeline } from "../thinking-timeline";
import type { StreamActivityEntry } from "@/features/intelligence/types/query";

interface StreamingPanelProps {
  pending: boolean;
  steps: StreamActivityEntry[];
  recovering: boolean;
  /** Answer text streamed so far; changes on every token. */
  answerPreview: string;
}

/** The in-flight run: reasoning timeline plus the answer as it types out. */
export function StreamingPanel({
  pending,
  steps,
  recovering,
  answerPreview,
}: StreamingPanelProps) {
  if (!pending) return null;
  return (
    <ThinkingTimeline
      steps={steps}
      recovering={recovering}
      answerPreview={answerPreview}
    />
  );
}
