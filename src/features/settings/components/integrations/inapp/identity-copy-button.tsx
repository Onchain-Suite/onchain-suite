import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const CopyIcon = hugeicon(Copy01Icon, "CopyIcon");

interface IdentityCopyButtonProps {
  label: string;
  done: boolean;
  onClick: () => void;
}

const IdentityCopyButton = ({
  label,
  done,
  onClick,
}: IdentityCopyButtonProps) => (
  <Button
    variant="outline"
    size="icon"
    type="button"
    className="shrink-0"
    aria-label={label}
    onClick={onClick}
  >
    {done ? (
      <CheckIcon className="h-4 w-4 text-primary" aria-hidden="true" />
    ) : (
      <CopyIcon className="h-4 w-4" aria-hidden="true" />
    )}
  </Button>
);

export default IdentityCopyButton;
