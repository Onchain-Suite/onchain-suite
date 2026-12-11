import type { ChartSpan } from "../contracts";

export interface WidthOption {
  span: ChartSpan;
  label: string;
  /** The button's accessible name. */
  name: string;
}

/** Card widths on the 3-column grid, in the order the editor lists them. */
export const WIDTH_OPTIONS: readonly WidthOption[] = [
  { span: 1, label: "1", name: "One column" },
  { span: 2, label: "2", name: "Two columns" },
  { span: 3, label: "Full", name: "Full width" },
];
