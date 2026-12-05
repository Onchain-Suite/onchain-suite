import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { v4 as uuidv4 } from "uuid";

import { hugeicon } from "@/components/common/hugeicon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ChevronDownIcon = hugeicon(ArrowDown01Icon, "ChevronDownIcon");

interface MenuItem {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick?: () => void;
}

interface ReusableDropdownMenuProps {
  triggerText: string;
  triggerVariant?:
    "default" | "outline" | "secondary" | "ghost" | "link" | "destructive";
  menuItems: MenuItem[];
  contentWidth?: string;
  align?: "start" | "center" | "end";
}

export function ReusableDropdownMenu({
  triggerText,
  triggerVariant = "default",
  menuItems,
  contentWidth = "w-56",
  align = "end",
}: ReusableDropdownMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={triggerVariant}>
          {triggerText}
          <ChevronDownIcon className="ml-2 h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className={contentWidth}>
        {menuItems.map((item) => {
          const IconComponent = item.icon;
          return (
            <DropdownMenuItem key={uuidv4()} onClick={item.onClick}>
              <IconComponent className="mr-2 h-4 w-4" />
              {item.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
