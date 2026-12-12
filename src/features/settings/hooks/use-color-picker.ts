"use client";

import { useState } from "react";

import {
  COLOR_SAVE_DELAY_MS,
  DEFAULT_BRAND_COLOR,
} from "../constants/color-picker";

export interface UseColorPickerParams {
  defaultColor?: string;
  onColorChange?: (color: string) => void;
  onOpenChange: (open: boolean) => void;
}

export interface UseColorPickerResult {
  color: string;
  setColor: (color: string) => void;
  saving: boolean;
  cancel: () => void;
  save: () => Promise<void>;
}

/** Draft color plus the (simulated) save that reports it and closes. */
export function useColorPicker({
  defaultColor = DEFAULT_BRAND_COLOR,
  onColorChange,
  onOpenChange,
}: UseColorPickerParams): UseColorPickerResult {
  const [color, setColor] = useState(defaultColor);
  const [saving, setSaving] = useState(false);

  const cancel = () => onOpenChange(false);

  const save = async () => {
    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, COLOR_SAVE_DELAY_MS));
    setSaving(false);
    if (onColorChange) onColorChange(color);
    onOpenChange(false);
  };

  return { color, setColor, saving, cancel, save };
}
