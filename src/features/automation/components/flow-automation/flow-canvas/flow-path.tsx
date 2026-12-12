"use client";

import { Fragment } from "react";

import { CanvasCard } from "./canvas-card";
import { EndMark } from "./end-mark";
import { SlotLine } from "./slot-line";
import { PATH_LABELS } from "@/automation/constants/flow-canvas";
import { forkOpen } from "@/automation/utils/flow-canvas";
import type { FlowPath as FlowPathData } from "@/automation/utils/flow-tree";

interface FlowPathProps {
  path: FlowPathData;
}

/** A run of steps with a "+" before each, forks drawn as side-by-side paths. */
export function FlowPath({ path }: FlowPathProps) {
  const last = path.steps[path.steps.length - 1]?.item;
  // After paths that never meet, each path ends on its own, with its own "+".
  const endsInOpenFork = last?.kind === "branch" && forkOpen(last.paths);
  const trailing = path.tails.length > 0 && !endsInOpenFork;
  // Nothing follows here: the automation finishes for whoever gets this far.
  const finishes = !endsInOpenFork && !path.tails.some((t) => t.target);
  return (
    <>
      {path.steps.map((step) => (
        <Fragment key={step.item.id}>
          <SlotLine slots={step.slots} />
          {step.item.kind === "branch" ? (
            <div className="ab-branch">
              <CanvasCard id={step.item.id} />
              <div
                className={`ab-fork${forkOpen(step.item.paths) ? " ab-fork--open" : ""}`}
              >
                {step.item.paths.map((p) => (
                  <div className="ab-col" key={p.handle}>
                    <span className={`ab-pathlbl ab-pathlbl--${p.handle}`}>
                      {PATH_LABELS[p.handle]}
                    </span>
                    <FlowPath path={p.path} />
                    <span className="ab-grow" aria-hidden="true" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <CanvasCard id={step.item.id} />
          )}
        </Fragment>
      ))}
      {trailing && <SlotLine slots={path.tails} end={path.steps.length > 0} />}
      {finishes && <EndMark />}
    </>
  );
}
