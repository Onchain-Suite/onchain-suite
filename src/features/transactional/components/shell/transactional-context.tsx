"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { EmailEnvironment } from "@/transactional/contracts";

const STORAGE_KEY = "ocs.transactional.mode";

export interface TransactionalPageState {
  /** Live or Test: which sends the log shows, and which key the snippets use. */
  mode: EmailEnvironment;
  setMode: (mode: EmailEnvironment) => void;
  /** Opens "New template" from anywhere on the page (header, empty states). */
  openCreate: () => void;
}

const TransactionalContext = createContext<TransactionalPageState | null>(null);

interface ProviderProps {
  onCreate: () => void;
  children: React.ReactNode;
}

/**
 * Page-wide state for Transactional. The mode is remembered in this browser,
 * so a developer testing with sk_test_ keys stays in Test across tabs and
 * reloads. It starts Live on the server and on first paint, then reads the
 * saved value, so the server and client render the same thing.
 */
export function TransactionalProvider({ onCreate, children }: ProviderProps) {
  const [mode, setModeState] = useState<EmailEnvironment>("live");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "test") {
        setModeState("test");
      }
    } catch {
      // Storage can be blocked; Live is the safe default.
    }
  }, []);

  const setMode = useCallback((next: EmailEnvironment) => {
    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not remembered, still switched.
    }
  }, []);

  const value = useMemo(
    () => ({ mode, setMode, openCreate: onCreate }),
    [mode, setMode, onCreate]
  );
  return (
    <TransactionalContext.Provider value={value}>
      {children}
    </TransactionalContext.Provider>
  );
}

const FALLBACK: TransactionalPageState = {
  mode: "live",
  setMode: () => {},
  openCreate: () => {},
};

/** The page state; outside the shell (a test, a stray mount) it reads Live. */
export function useTransactionalPage(): TransactionalPageState {
  return useContext(TransactionalContext) ?? FALLBACK;
}
