import { PlusSignIcon, RepeatIcon } from "@hugeicons/core-free-icons";

import { hugeicon, SectionEmpty } from "@/components/common";

import { LOOPS_FIRST_RUN_STEPS } from "@/automation/constants/loops-first-run";
import {
  LOOPS_FIRST_RUN_BODY,
  LOOPS_FIRST_RUN_ON_CHAIN,
} from "@/automation/constants/loops-list";

const NewGlyph = hugeicon(PlusSignIcon, "NewGlyph");
const LoopGlyph = hugeicon(RepeatIcon, "LoopGlyph");

/** No Loops at all yet: what a Loop is, and the way to build one. */
export function LoopsFirstRun() {
  return (
    <SectionEmpty
      icon={LoopGlyph}
      title="No Loops yet"
      body={LOOPS_FIRST_RUN_BODY}
      waits={false}
      action={{ label: "New Loop", href: "/automations/new", icon: NewGlyph }}
      onChain={LOOPS_FIRST_RUN_ON_CHAIN}
      preview={{ kind: "flow", steps: LOOPS_FIRST_RUN_STEPS }}
    />
  );
}
