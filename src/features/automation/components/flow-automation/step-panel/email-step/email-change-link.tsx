export interface EmailChangeLinkProps {
  onClick: () => void;
}

/** The small "Change" link on the email field's label row. */
export function EmailChangeLink({ onClick }: EmailChangeLinkProps) {
  return (
    <button type="button" className="abp-link" onClick={onClick}>
      Change
    </button>
  );
}
