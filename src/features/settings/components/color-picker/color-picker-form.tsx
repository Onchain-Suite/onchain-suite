import { RefreshIcon } from "@hugeicons/core-free-icons";
import { useId } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { ColorPresets } from "./color-presets";
import {
  useColorPicker,
  type UseColorPickerParams,
} from "@/settings/hooks/use-color-picker";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

/**
 * The picker body: native colour input, hex box with its inline error,
 * presets and the footer. Mounted fresh on each open, so it always starts on
 * the saved colour it is given.
 */
export function ColorPickerForm(props: UseColorPickerParams) {
  const { color, setColor, swatch, error, saving, cancel, save } =
    useColorPicker(props);
  const errorId = useId();

  return (
    <>
      <div className="mt-6 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            <input
              type="color"
              value={swatch}
              onChange={(e) => setColor(e.target.value)}
              className="h-16 w-16 cursor-pointer appearance-none overflow-hidden rounded-xl border-2 border-border/80 bg-transparent lg:h-20 lg:w-20"
            />
            <Input
              value={color}
              onChange={(e) => setColor(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="h-12 flex-1 border-border/80 font-mono uppercase"
            />
          </div>
          {error ? (
            <p id={errorId} role="alert" className="text-xs text-destructive">
              {error}
            </p>
          ) : null}
        </div>
        <ColorPresets onSelect={setColor} />
      </div>
      <DialogFooter className="mt-6">
        <Button variant="outline" onClick={cancel} className="border-border/80">
          Cancel
        </Button>
        <Button
          onClick={save}
          disabled={saving || Boolean(error)}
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
    </>
  );
}
