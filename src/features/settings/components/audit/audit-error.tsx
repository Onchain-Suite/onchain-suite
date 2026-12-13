interface AuditErrorProps {
  onRetry: () => void;
}

export function AuditError({ onRetry }: AuditErrorProps) {
  return (
    <p className="text-sm text-warning">
      Couldn&apos;t load the audit log.{" "}
      <button
        type="button"
        onClick={onRetry}
        className="font-medium text-link hover:underline"
      >
        Retry
      </button>
    </p>
  );
}
