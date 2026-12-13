interface NoValueProps {
  className?: string;
}

/**
 * The placeholder for a figure that has no value (unknown, not zero). A plain
 * hyphen, the convention the rest of the app uses, with "No data" for screen
 * readers so a bare "-" is not read out as "dash" or "minus".
 */
export function NoValue({ className }: NoValueProps) {
  return (
    <span className={className}>
      <span aria-hidden="true">-</span>
      <span className="sr-only">No data</span>
    </span>
  );
}
