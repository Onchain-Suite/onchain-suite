import {
  BarChartHorizontalIcon,
  ChartAreaIcon,
  ChartBarStackedIcon,
  ChartColumnIcon,
  ChartLineIcon,
  ChartRadarIcon,
  ChartRingIcon,
  HashtagIcon,
  PieChart01Icon,
  Table01Icon,
  Target01Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

import type { ChartKind } from "../contracts";

/** One glyph per chart type, wherever a chart is named without being drawn. */
export const CHART_ICON: Record<ChartKind, IconSvgElement> = {
  line: ChartLineIcon,
  area: ChartAreaIcon,
  bar: ChartColumnIcon,
  stacked: ChartBarStackedIcon,
  hbar: BarChartHorizontalIcon,
  donut: ChartRingIcon,
  pie: PieChart01Icon,
  radar: ChartRadarIcon,
  radial: Target01Icon,
  number: HashtagIcon,
  table: Table01Icon,
};
