import { memo } from "react";

interface SettingsLoadErrorProps {
  /** What failed to load, e.g. "Couldn't load the AI settings." */
  message: string;
  onRetry: () => void;
}

/** Warning line with a Retry link, shown when a settings query failed. */
export const SettingsLoadError = memo(function SettingsLoadError({
  message,
  onRetry,
}: SettingsLoadErrorProps) {
  return (
    <p className="text-sm text-warning">
      {message}{" "}
      <button
        type="button"
        onClick={onRetry}
        className="font-medium text-link hover:underline"
      >
        Retry
      </button>
    </p>
  );
});
