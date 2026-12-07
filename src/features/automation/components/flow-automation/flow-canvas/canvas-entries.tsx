"use client";

import { Fragment } from "react";

import { CanvasCard } from "./canvas-card";
import { EntryTools } from "./entry-tools";
import { FlowPath } from "./flow-path";
import { TriggerMenu } from "./trigger-menu";
import { useFlowCanvasContext } from "@/automation/hooks/use-flow-canvas-context";
import { canUnsplit, MAX_TRIGGERS } from "@/automation/utils/flow-tree";

/** The triggers (together or as lanes) followed by the shared flow. */
export function CanvasEntries() {
  const { tree, onSetSplit } = useFlowCanvasContext();
  return (
    <>
      <EntryTools
        count={tree.roots.length}
        split={tree.split}
        canUnsplit={canUnsplit(tree)}
        onSetSplit={onSetSplit}
        addMenu={tree.roots.length < MAX_TRIGGERS ? <TriggerMenu /> : null}
      />
      {tree.split ? (
        <div className="ab-fork ab-fork--entries">
          {tree.lanes.map((lane) => (
            <div className="ab-col" key={lane.root}>
              <CanvasCard id={lane.root} trigger />
              <FlowPath path={lane.path} />
              <span className="ab-grow" aria-hidden="true" />
            </div>
          ))}
        </div>
      ) : (
        <div className="ab-triggers">
          {tree.roots.map((id, i) => (
            <Fragment key={id}>
              {i > 0 && (
                <span className="ab-or" aria-hidden="true">
                  OR
                </span>
              )}
              <CanvasCard id={id} trigger />
            </Fragment>
          ))}
        </div>
      )}
      {/* A join exists exactly when the shared flow has a first step. */}
      {tree.split && tree.path.steps.length > 0 ? (
        <>
          <span className="ab-line" aria-hidden="true" />
          <span className="ab-join">Then everyone</span>
          <FlowPath path={tree.path} />
        </>
      ) : tree.split ? null : (
        <FlowPath path={tree.path} />
      )}
    </>
  );
}
