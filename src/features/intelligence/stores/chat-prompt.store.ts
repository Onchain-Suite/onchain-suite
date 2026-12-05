import { create } from "zustand";

interface ChatPromptState {
  prompt: string;
  setPrompt: (value: string) => void;
  /** Dictation: appends a transcript after the current text. */
  appendPrompt: (text: string) => void;
  clearPrompt: () => void;
}

/**
 * The chat composer's draft text. It lives outside the chat tree so a keystroke
 * re-renders only the composer (the one subscriber), while the history panel
 * (reload a past prompt), the starter chips and submit can still reach it. It
 * outlives the composer, which unmounts while History is open, so a draft
 * survives that trip.
 */
export const useChatPromptStore = create<ChatPromptState>()((set) => ({
  prompt: "",
  setPrompt: (value) => set({ prompt: value }),
  appendPrompt: (text) =>
    set((state) => ({
      prompt: state.prompt.trim() ? `${state.prompt.trim()} ${text}` : text,
    })),
  clearPrompt: () => set({ prompt: "" }),
}));
