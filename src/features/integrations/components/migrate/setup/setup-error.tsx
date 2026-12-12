import { Alert02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/reui/alert";
import { Button } from "@/components/ui/button";

export interface SetupErrorProps {
  title: string;
  message: string;
  onRetry: () => void;
}

/** An inline failure inside the wizard, with a second try beside it. */
export function SetupError({ title, message, onRetry }: SetupErrorProps) {
  return (
    <Alert variant="destructive">
      <Icon icon={Alert02Icon} />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
      <AlertAction>
        <Button size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      </AlertAction>
    </Alert>
  );
}
