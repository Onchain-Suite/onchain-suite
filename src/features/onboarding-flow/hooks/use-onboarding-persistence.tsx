import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "onboarding-progress";

interface UseOnboardingPersistence<T> {
  step: number;
  data: Partial<T>;
  setStep: (step: number) => void;
  setData: (data: Partial<T>) => void;
  reset: () => void;
}

/**
 * Wizard progress persisted across reloads, scoped to ONE account.
 *
 * Saved progress is stamped with the id of the user who wrote it. Without the
 * stamp, signing out and creating a second account in the same browser loaded
 * the first account's answers into the new account's form. Progress from
 * another account, or from before the stamp existed, is discarded, not shown.
 *
 * `userId` is undefined while the session loads; nothing is read or written
 * until it is known, so a pending session can neither restore nor overwrite.
 */
export function useOnboardingPersistence<T>(
  userId: string | undefined
): UseOnboardingPersistence<T> {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialStep = parseInt(searchParams?.get("step") ?? "1", 10);

  const [step, setStepState] = useState<number>(initialStep);
  const [data, setDataState] = useState<Partial<T>>({});
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  // Load once the account is known, and only progress that account wrote.
  useEffect(() => {
    if (!userId || loadedFor === userId) return;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed?.userId === userId) {
          if (parsed?.step) setStepState(parsed.step);
          if (parsed?.data) setDataState(parsed.data);
          router.replace(`/onboarding?step=${parsed.step ?? 1}`);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        console.warn("Invalid onboarding localStorage data");
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoadedFor(userId);
  }, [router, userId, loadedFor]);

  // Save on any change, but only after this account's progress was loaded.
  useEffect(() => {
    if (!userId || loadedFor !== userId) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ userId, step, data }));
  }, [userId, loadedFor, step, data]);

  // Reflect step in URL
  useEffect(() => {
    router.replace(`/onboarding?step=${step}`);
  }, [router, step]);

  const setStep = useCallback((newStep: number) => {
    setStepState(newStep);
  }, []);

  const setData = useCallback((newData: Partial<T>) => {
    setDataState((prev) => ({ ...prev, ...newData }));
  }, []);

  const reset = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setStepState(1);
    setDataState({});
  }, []);

  return {
    step,
    data,
    setStep,
    setData,
    reset,
  };
}
