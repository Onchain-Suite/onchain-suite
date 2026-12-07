import { MISSING } from "@/utils/number-format";

interface KnownValueProps {
  /** A formatted number; the shared MISSING mark when it is unknown. */
  text: string;
}

/** A formatted figure, or "-" read as "No data" when it is unknown. */
export function KnownValue({ text }: KnownValueProps) {
  if (text !== MISSING) return text;
  return (
    <>
      <span aria-hidden="true">{MISSING}</span>
      <span className="sr-only">No data</span>
    </>
  );
}
