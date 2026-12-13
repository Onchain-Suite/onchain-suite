import { motion } from "motion/react";
import { memo } from "react";

import { COLOR_PRESETS } from "@/settings/constants/color-picker";

interface ColorPresetsProps {
  onSelect: (color: string) => void;
}

export const ColorPresets = memo(function ColorPresets({
  onSelect,
}: ColorPresetsProps) {
  return (
    <div>
      <p className="mb-3 text-sm font-medium text-foreground">Presets</p>
      <div className="flex flex-wrap gap-2">
        {COLOR_PRESETS.map((presetColor) => (
          <motion.button
            key={presetColor}
            onClick={() => onSelect(presetColor)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="h-10 w-10 rounded-lg shadow-md transition-transform"
            style={{ backgroundColor: presetColor }}
          />
        ))}
      </div>
    </div>
  );
});
