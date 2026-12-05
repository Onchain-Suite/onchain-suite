import { BoxesNarrow } from "@/website/components/retention-playbook/sketch/diagrams/boxes-narrow";
import { BoxesWide } from "@/website/components/retention-playbook/sketch/diagrams/boxes-wide";
import { FunnelNarrow } from "@/website/components/retention-playbook/sketch/diagrams/funnel-narrow";
import { FunnelWide } from "@/website/components/retention-playbook/sketch/diagrams/funnel-wide";
import { HubNarrow } from "@/website/components/retention-playbook/sketch/diagrams/hub-narrow";
import { HubWide } from "@/website/components/retention-playbook/sketch/diagrams/hub-wide";
import { StackNarrow } from "@/website/components/retention-playbook/sketch/diagrams/stack-narrow";
import { StackWide } from "@/website/components/retention-playbook/sketch/diagrams/stack-wide";
import { TimelineNarrow } from "@/website/components/retention-playbook/sketch/diagrams/timeline-narrow";
import { TimelineWide } from "@/website/components/retention-playbook/sketch/diagrams/timeline-wide";
import type { Diagram } from "@/website/types/retention-playbook";
import { seededRandom } from "@/website/utils/sketch";

/* Hand-drawn diagrams, server rendered. Each diagram draws twice: a wide
   layout for desktop and a narrow one for phones (CSS shows one), so labels
   stay legible instead of scaling down. `--i` staggers the draw-in order. */

export interface DiagramSketchProps {
  diagram: Diagram;
  seed: number;
}

/** Draws a diagram in both layouts from one seed. */
export function DiagramSketch({ diagram, seed }: DiagramSketchProps) {
  // Separate generators per layout: each layout's wobble is independent of
  // how many strokes the other one drew.
  const wide = seededRandom(seed);
  const narrow = seededRandom(seed + 1);
  switch (diagram.type) {
    case "ladder":
      return (
        <>
          <BoxesWide items={diagram.steps} rand={wide} />
          <BoxesNarrow items={diagram.steps} rand={narrow} />
        </>
      );
    case "flow":
      return (
        <>
          <BoxesWide items={diagram.nodes} rand={wide} />
          <BoxesNarrow items={diagram.nodes} rand={narrow} />
        </>
      );
    case "timeline":
      return (
        <>
          <TimelineWide points={diagram.points} rand={wide} />
          <TimelineNarrow points={diagram.points} rand={narrow} />
        </>
      );
    case "stack":
      return (
        <>
          <StackWide layers={diagram.layers} rand={wide} />
          <StackNarrow layers={diagram.layers} rand={narrow} />
        </>
      );
    case "hub":
      return (
        <>
          <HubWide
            centre={diagram.centre}
            spokes={diagram.spokes}
            rand={wide}
          />
          <HubNarrow
            centre={diagram.centre}
            spokes={diagram.spokes}
            rand={narrow}
          />
        </>
      );
    case "funnel":
      return (
        <>
          <FunnelWide stages={diagram.stages} rand={wide} />
          <FunnelNarrow stages={diagram.stages} rand={narrow} />
        </>
      );
  }
}
