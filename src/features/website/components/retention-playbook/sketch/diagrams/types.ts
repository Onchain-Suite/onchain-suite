import type { StageTone } from "@/website/types/retention-playbook";

export interface Item {
  label: string;
  note?: string;
  tone?: StageTone;
}

export interface TimelinePoint {
  when: string;
  label: string;
}

export interface StackLayer {
  label: string;
  note: string;
}

export type FlowDir = "in" | "out" | "both";

export interface Spoke {
  label: string;
  note?: string;
  dir?: FlowDir;
  tone?: StageTone;
}

export interface HubCentre {
  label: string;
  note?: string;
}

export interface FunnelStage {
  label: string;
  note: string;
  tone?: StageTone;
}
