import type { CampaignStatusMeta } from "@/campaigns/types/status-meta";

export const TYPE_LABEL: Record<string, string> = {
  "email-blast": "Email blast",
  newsletter: "Newsletter",
  "smart-sending": "Smart campaign",
  automation: "Automation",
};

export const STATUS_META: Record<string, CampaignStatusMeta> = {
  sent: {
    label: "Sent",
    dot: "bg-success",
    text: "text-success",
    bg: "bg-success/10",
  },
  sending: {
    label: "Sending",
    dot: "bg-info",
    text: "text-info",
    bg: "bg-info/10",
  },
  scheduled: {
    label: "Scheduled",
    dot: "bg-info",
    text: "text-info",
    bg: "bg-info/10",
  },
  paused: {
    label: "Paused",
    dot: "bg-warning",
    text: "text-warning",
    bg: "bg-warning/10",
  },
  draft: {
    label: "Draft",
    dot: "bg-muted-foreground/60",
    text: "text-muted-foreground",
    bg: "bg-muted",
  },
  failed: {
    label: "Failed",
    dot: "bg-error",
    text: "text-error",
    bg: "bg-error/10",
  },
};

export const EVENT_TONE: Record<string, string> = {
  opened: "bg-info/10 text-info",
  open: "bg-info/10 text-info",
  viewed: "bg-info/10 text-info",
  clicked: "bg-success/10 text-success",
  click: "bg-success/10 text-success",
  unsubscribed: "bg-muted text-muted-foreground",
  unsubscribe: "bg-muted text-muted-foreground",
  bounced: "bg-warning/10 text-warning",
  bounce: "bg-warning/10 text-warning",
  failed: "bg-error/10 text-error",
};

// Recent activity is hidden until the per-recipient GET /campaigns/{id}/activity
// endpoint ships (see campaignsService.getActivity). The component + query stay
// wired - flip this to true to bring the section back.
export const SHOW_RECENT_ACTIVITY: boolean = false;

export const ACTIVITY_SKELETON_KEYS = ["a", "b", "c", "d"] as const;
