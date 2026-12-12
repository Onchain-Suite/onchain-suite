import { create } from "zustand";

interface CanvasMenuState {
  /** Key of the one open "+" or "add a way in" menu, or null. */
  menuAt: string | null;
  setMenuAt: (key: string | null) => void;
  reset: () => void;
}

/** Which canvas menu is open; one at a time, read by the "+" lines that own them. */
export const useCanvasMenuStore = create<CanvasMenuState>()((set) => ({
  menuAt: null,
  setMenuAt: (key) => set({ menuAt: key }),
  reset: () => set({ menuAt: null }),
}));

/** Whether the menu with this key is the open one. */
export const useIsCanvasMenuOpen = (key: string) =>
  useCanvasMenuStore((s) => s.menuAt === key);

/** Open (a key) or close (null) a canvas menu. */
export const useSetCanvasMenu = () => useCanvasMenuStore((s) => s.setMenuAt);
