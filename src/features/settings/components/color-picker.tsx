import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { ColorPickerForm } from "./color-picker/color-picker-form";

interface ColorPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "primary" | "secondary";
  defaultColor?: string;
  onColorChange?: (color: string) => void | Promise<unknown>;
}

const ColorPicker = ({
  open,
  onOpenChange,
  type,
  defaultColor,
  onColorChange,
}: ColorPickerProps) => (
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
      {/* Keyed on the saved colour so a reopen, or a refetch that changes it,
          starts the form on the current value instead of a stale draft. */}
      <ColorPickerForm
        key={defaultColor}
        defaultColor={defaultColor}
        onColorChange={onColorChange}
        onOpenChange={onOpenChange}
      />
    </DialogContent>
  </Dialog>
);

export default ColorPicker;
