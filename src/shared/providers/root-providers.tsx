"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import posthog from "posthog-js";
import { useEffect, useRef } from "react";

import { CommandPaletteProvider } from "@/components/common/command-palette";
import { BackToTop } from "@/components/ui/back-to-top";
import { Toaster } from "@/components/ui/sonner";

import { useSession } from "@/lib/auth-client";
import { getQueryClient } from "@/lib/query/get-query-client";

import { ThemeProvider } from "./theme-provider";

function PostHogIdentity() {
  const { data: session, isPending } = useSession();
  const identifiedUserId = useRef<string | null>(null);
  const user = session?.user;

  useEffect(() => {
    if (isPending || !user?.id || identifiedUserId.current === user.id) return;

    if (identifiedUserId.current) {
      posthog.reset();
    }

    posthog.identify(user.id, {
      email: user.email,
      name: user.name,
    });
    identifiedUserId.current = user.id;
  }, [isPending, user?.email, user?.id, user?.name]);

  return null;
}

export const RootProviders = ({ children }: { children: React.ReactNode }) => {
  const queryClient = getQueryClient();

  useEffect(() => {
    const handler = (_event: Event) => {
      queryClient.clear();
    };

    window.addEventListener("onchain:org-changed", handler);
    return () => window.removeEventListener("onchain:org-changed", handler);
  }, [queryClient]);

  return (
    <NuqsAdapter>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <PostHogIdentity />
          <CommandPaletteProvider>{children}</CommandPaletteProvider>
          <BackToTop />
        </ThemeProvider>
        <Toaster
          position="top-center"
          toastOptions={{ duration: 3000 }}
          richColors
        />
        <ReactQueryDevtools buttonPosition="bottom-left" />
      </QueryClientProvider>
    </NuqsAdapter>
  );
};
