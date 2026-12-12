"use client";

import { useState } from "react";
import { toast } from "sonner";

import {
  COLOR_PICKER_COPY,
  DEFAULT_BRAND_COLOR,
} from "@/settings/constants/color-picker";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";
import { normalizeHexColor } from "@/settings/utils/hex-color";

export interface UseColorPickerParams {
  defaultColor?: string;
  /** Receives canonical `#RRGGBB`; may be async. A throw keeps the dialog open. */
  onColorChange?: (color: string) => void | Promise<unknown>;
  onOpenChange: (open: boolean) => void;
}

export interface UseColorPickerResult {
  /** The text in the hex box, as typed (not necessarily a colour). */
  color: string;
  setColor: (color: string) => void;
  /** Lowercase `#rrggbb` for the native colour input: the typed colour, else the default. */
  swatch: string;
  /** Inline error while the text is not a hex colour. */
  error: string | undefined;
  saving: boolean;
  cancel: () => void;
  save: () => Promise<void>;
}

/**
 * Draft colour plus the save that validates it, reports it as `#RRGGBB` and
 * closes. Mount it per open (inside the dialog content) so each open starts
 * from the current saved colour.
 */
export function useColorPicker({
  defaultColor = DEFAULT_BRAND_COLOR,
  onColorChange,
  onOpenChange,
}: UseColorPickerParams): UseColorPickerResult {
  const [color, setColor] = useState(defaultColor);
  const [saving, setSaving] = useState(false);

  const normalized = normalizeHexColor(color);
  const fallback = normalizeHexColor(defaultColor) ?? DEFAULT_BRAND_COLOR;

  const save = async () => {
    if (!normalized || saving) return;
    setSaving(true);
    try {
      await onColorChange?.(normalized);
      onOpenChange(false);
    } catch (error) {
      toast.error(errorOrFallback(error, COLOR_PICKER_COPY.saveFailed));
    } finally {
      // A no-op if the picker unmounted meanwhile (React ignores the update).
      setSaving(false);
    }
  };

  return {
    color,
    setColor,
    swatch: (normalized ?? fallback).toLowerCase(),
    error: normalized ? undefined : COLOR_PICKER_COPY.invalid,
    saving,
    cancel: () => onOpenChange(false),
    save,
  };
}
