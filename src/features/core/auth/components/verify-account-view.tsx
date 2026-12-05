"use client";

import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Mail01Icon,
  RefreshIcon,
  SentIcon,
} from "@hugeicons/core-free-icons";
import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { cn, isJsonObject } from "@/lib/utils";

import { safeRedirectPath } from "@/auth/utils/safe-redirect";
import { hugeicon } from "@/shared/components/common/hugeicon";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { AUTH_ROUTES } from "@/shared/config/app-routes";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");
const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");
const XCircleIcon = hugeicon(CancelCircleIcon, "XCircleIcon");

function VerifyAccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams?.get("token") ?? null;
  const [status, setStatus] = useState<
    "verifying" | "success" | "error" | "pending"
  >(token ? "verifying" : "pending");
  const [resending, setResending] = useState(false);
  // An unverified user can resend the link even when the email isn't in the URL
  // (e.g. they followed an old link, or refreshed): prefill from `?email=` when
  // present, otherwise let them type it.
  const [resendEmail, setResendEmail] = useState(
    () => searchParams?.get("email") ?? ""
  );
  const sentTo = searchParams?.get("email")?.trim() ?? "";
  // A verification token is single-use. The effect can run twice for one token
  // (StrictMode, or a new searchParams identity); a second call gets "already
  // verified" and would flip the UI to an error while the first call's
  // redirect still fires. Verify each token once.
  const verifiedTokenRef = useRef<string | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    },
    []
  );

  useEffect(() => {
    if (!token) {
      setStatus("pending");
      return;
    }
    if (verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;

    const verifyEmail = async () => {
      try {
        // We now call our custom verification API which handles the
        // selector/verifier hashing logic and updates the user status.
        const response = await fetch(
          `/api/v1/auth/verify-email?token=${token}`
        );

        let data: unknown = null;
        try {
          data = await response.json();
        } catch (e) {
          console.error("Failed to parse verification API response", e);
        }

        if (!response.ok) {
          const message = isJsonObject(data) ? data.message : undefined;
          console.error("Verification error:", message);
          setStatus("error");
          toast.error(
            typeof message === "string" && message.length > 0
              ? message
              : "Verification failed"
          );
          return;
        }

        setStatus("success");
        toast.success("Email verified successfully!");

        // Invited members carry a redirectTo (their invite accept link) -
        // send them there; owners continue to onboarding.
        const redirectTo = safeRedirectPath(searchParams?.get("redirectTo"));
        redirectTimerRef.current = setTimeout(() => {
          router.push(redirectTo ?? AUTH_ROUTES.ONBOARDING);
        }, 5000);
      } catch (error) {
        console.error("Verification exception:", error);
        setStatus("error");
        toast.error("An unexpected error occurred during verification");
      }
    };

    verifyEmail();
  }, [token, router, searchParams]);

  const handleResend = async () => {
    const email = resendEmail.trim();
    // An empty string also fails this, so it covers "no email entered" too.
    if (!email.includes("@")) {
      toast.error("Enter your email address to resend the link.");
      return;
    }
    setResending(true);
    try {
      // Our own resend endpoint (better-auth's native flow isn't the path we
      // use). It's enumeration-safe and only sends for a still-unverified
      // account, deduped to one email per minute server-side.
      const res = await fetch("/api/v1/auth/resend-verification", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
        credentials: "include",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        toast.error(data?.message ?? "Failed to resend verification email");
        return;
      }
      // The endpoint responds 200 whether or not the account exists / is still
      // unverified, so keep the confirmation generic and never leak which.
      toast.success(
        "If your account still needs verifying, a new link is on its way."
      );
    } catch (_e) {
      String(_e);
      toast.error("An unexpected error occurred");
    } finally {
      setResending(false);
    }
  };

  // Input + button shared by the "pending" (check your inbox) and "error"
  // (expired/invalid link) states: both let an unverified user resend.
  const resendBlock = (
    <div className="space-y-3">
      <input
        type="email"
        inputMode="email"
        autoComplete="email"
        value={resendEmail}
        onChange={(e) => setResendEmail(e.target.value)}
        placeholder="you@example.com"
        aria-label="Email address"
        className="h-12 w-full rounded-xl border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-primary"
      />
      <Button
        onClick={handleResend}
        disabled={resending}
        className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-lg shadow-primary/20 transition-all duration-300"
      >
        {resending ? (
          <ArrowPathIcon
            aria-hidden="true"
            className="mr-2 h-4 w-4 animate-spin"
          />
        ) : (
          <PaperAirplaneIcon aria-hidden="true" className="mr-2 h-4 w-4" />
        )}
        Resend Verification Email
      </Button>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-md mx-auto"
    >
      <Card className="border-none shadow-none bg-card/50 backdrop-blur-sm">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-6">
            <div
              className={cn(
                "h-20 w-20 rounded-2xl flex items-center justify-center transition-all duration-500",
                status === "verifying" && "bg-info-bg text-info animate-pulse",
                status === "success" && "bg-success-bg text-success scale-110",
                status === "error" && "bg-error-bg text-error",
                status === "pending" && "bg-brand-subtle text-link"
              )}
            >
              {status === "verifying" && (
                <ArrowPathIcon
                  aria-hidden="true"
                  className="h-10 w-10 animate-spin"
                />
              )}
              {status === "success" && (
                <CheckCircleIcon aria-hidden="true" className="h-10 w-10" />
              )}
              {status === "error" && (
                <XCircleIcon aria-hidden="true" className="h-10 w-10" />
              )}
              {status === "pending" && (
                <EnvelopeIcon aria-hidden="true" className="h-10 w-10" />
              )}
            </div>
          </div>
          <CardTitle className="text-3xl font-light tracking-tight text-foreground">
            {status === "verifying" && "Verifying account"}
            {status === "success" && "Welcome aboard!"}
            {status === "error" && "Verification failed"}
            {status === "pending" && "Check your inbox"}
          </CardTitle>
          <CardDescription className="text-base mt-3 text-muted-foreground/80 leading-relaxed px-4">
            {status === "verifying" &&
              "We're currently validating your email address. This will only take a moment."}
            {status === "success" &&
              "Your email has been verified. We're getting your workspace ready now."}
            {status === "error" &&
              "The verification link is invalid or has expired. Please request a new one."}
            {/* Covers both outcomes of a sign-up without saying which one
                happened: a new account gets a verification link, an address
                that already has an account gets a sign-in link instead. The
                page must not reveal whether an address is registered. */}
            {status === "pending" &&
              `We've sent an email to ${sentTo || "your inbox"}. If you already have an account, it has a link to sign in instead.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {status === "success" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <Button
                onClick={() => {
                  const safe = safeRedirectPath(
                    searchParams?.get("redirectTo")
                  );
                  router.push(safe ?? AUTH_ROUTES.ONBOARDING);
                }}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-lg shadow-primary/20 transition-all duration-300"
              >
                Go to Dashboard
              </Button>
            </motion.div>
          )}
          {status === "error" && (
            <div className="space-y-3">
              {resendBlock}
              <Button
                variant="ghost"
                onClick={() => router.push(AUTH_ROUTES.LOGIN)}
                className="w-full h-12 rounded-xl text-muted-foreground hover:bg-muted/50"
              >
                Back to Login
              </Button>
            </div>
          )}
          {status === "pending" && (
            <div className="space-y-4">
              <div className="p-4 bg-muted/30 rounded-2xl border border-border/50">
                <p className="text-sm text-center text-muted-foreground italic">
                  Confirming your email helps us keep your account secure.
                </p>
              </div>
              {resendBlock}
            </div>
          )}
        </CardContent>
        <CardFooter className="justify-center border-t border-border/50 py-6">
          <p className="text-sm text-muted-foreground">
            Need help?{" "}
            <a
              href="mailto:support@onchain.com"
              className="text-link hover:underline font-medium"
            >
              Contact Support
            </a>
          </p>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

export function VerifyAccountView() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <ArrowPathIcon
            aria-hidden="true"
            className="h-8 w-8 animate-spin text-primary"
          />
        </div>
      }
    >
      <VerifyAccountContent />
    </Suspense>
  );
}
