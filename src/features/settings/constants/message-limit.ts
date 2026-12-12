export const MESSAGE_LIMIT_COPY = {
  loadFailed: "Couldn't load the message limit.",
  saved: "Message limit saved.",
  saveFailed: "Couldn't save the message limit.",
  readOnlyNote: "Only owners and admins can change the message limit.",
} as const;

/** Class for the two number boxes ("At most [3] messages ... every [7] days"). */
export const MESSAGE_LIMIT_NUMBER_CLASS = "h-9 w-20 text-center tabular-nums";
