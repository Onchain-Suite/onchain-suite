import { RefreshIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { ColorPresets } from "./color-picker/color-presets";
import { useColorPicker } from "@/settings/hooks/use-color-picker";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

interface ColorPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "primary" | "secondary";
  defaultColor?: string;
  onColorChange?: (color: string) => void;
}

const ColorPicker = ({
  open,
  onOpenChange,
  type,
  defaultColor,
  onColorChange,
}: ColorPickerProps) => {
  const { color, setColor, saving, cancel, save } = useColorPicker({
    defaultColor,
    onColorChange,
    onOpenChange,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-light tracking-tight text-foreground">
            Choose {type} color
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Select a color for your brand
          </DialogDescription>
        </DialogHeader>
        <div className="mt-6 space-y-6">
          <div className="flex items-center gap-4">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-16 w-16 cursor-pointer appearance-none overflow-hidden rounded-xl border-2 border-border/80 bg-transparent lg:h-20 lg:w-20"
            />
            <Input
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-12 flex-1 border-border/80 font-mono uppercase"
            />
          </div>
          <ColorPresets onSelect={setColor} />
        </div>
        <DialogFooter className="mt-6">
          <Button
            variant="outline"
            onClick={cancel}
            className="border-border/80"
          >
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={saving}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {saving ? (
              <ArrowPathIcon
                className="mr-2 h-4 w-4 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            Save color
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ColorPicker;
