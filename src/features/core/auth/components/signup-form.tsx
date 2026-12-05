"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail01Icon, UserIcon as UserGlyph } from "@hugeicons/core-free-icons";
import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { hugeicon } from "@/components/common";
import { CheckboxFormField, InputFormField } from "@/components/form-fields";
import { Form } from "@/components/ui/form";
import { LoadingButton } from "@/components/ui/loading-button";
import {
  isTurnstileConfigured,
  type TurnstileHandle,
  TurnstileWidget,
} from "@/components/ui/turnstile-widget";

import { AUTH_ROUTES, LEGAL_ROUTES } from "@/config/app-routes";
import { useLocalStorage } from "@/hooks/client";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import { isJsonObject } from "@/lib/utils";

import {
  AuthHeader,
  AuthLink,
  FormDivider,
  OAuthButtons,
  PasswordField,
  PasswordStrengthIndicator,
} from "./shared";
import { syncUserDataWithGuard } from "@/features/core/auth/actions";
import { safeRedirectPath } from "@/features/core/auth/utils/safe-redirect";
import {
  type SignUpFormData,
  signUpSchema,
} from "@/features/core/auth/validation";

const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const UserIcon = hugeicon(UserGlyph, "UserIcon");

interface SignUpFormProps {
  onSwitchToSignIn: () => void;
}

/** Only same-origin relative paths are allowed as a post-auth redirect. */
export function SignUpForm({ onSwitchToSignIn }: SignUpFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const turnstileRef = useRef<TurnstileHandle>(null);

  const { setValue } = useLocalStorage<SignUpFormData | null>("user", null);

  const router = useRouter();
  const searchParams = useSearchParams();
  // Prefill email when arriving from the sign-in "no account" flow
  // (/auth/signup?email=...).
  const prefilledEmail = searchParams?.get("email")?.trim() ?? "";

  const form = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: prefilledEmail,
      password: "",
      confirmPassword: "",
      acceptTerms: false,
      marketingEmails: false,
    },
  });

  const password = form.watch("password");

  const pickNonEmptyString = (...values: unknown[]) => {
    for (const value of values) {
      if (typeof value === "string" && value.trim().length > 0) return value;
    }
    return undefined;
  };

  const onSubmit = async (data: SignUpFormData) => {
    if (isTurnstileConfigured() && !captchaToken) {
      toast.error("Please complete the verification below.");
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await authClient.signUp.email({
        email: data.email,
        password: data.password,
        name: `${data.firstName} ${data.lastName}`,
        // Consent. The backend rejects a sign-up without acceptTerms: true,
        // and records both on the account only when one is newly created.
        acceptTerms: data.acceptTerms,
        marketingEmails: data.marketingEmails === true,
        // Bot gate - the custom /auth/sign-up/email handler verifies this
        // server-side before the account is created.
        turnstileToken: captchaToken,
      } as Parameters<typeof authClient.signUp.email>[0]);

      if (error) {
        turnstileRef.current?.reset(); // single-use token spent on the attempt
        toast.error(
          pickNonEmptyString(error.message) ??
            "Failed to create account. Please try again."
        );
        return;
      }

      try {
        // Sync user data to ensure firstName/lastName are saved properly
        await syncUserDataWithGuard(data);
      } catch (err) {
        console.error("Failed to sync user data:", err);
      }

      posthog.capture("account_created", { method: "password" });

      // Store form data for onboarding (used after they verify).
      setValue(data);
      // Neutral on purpose: the same success comes back whether or not the
      // address already had an account, and the email says which it was.
      toast.success("Check your email to continue.");
      // Take them to the "check your inbox" page (with resend) instead of
      // leaving them on the signup form. The email drives the resend action;
      // an invite redirectTo is carried through to after verification.
      const params = new URLSearchParams({ email: data.email });
      const redirectTo = safeRedirectPath(
        searchParams?.get("redirectTo") ?? null
      );
      if (redirectTo) params.set("redirectTo", redirectTo);
      router.push(`${AUTH_ROUTES.VERIFY_ACCOUNT}?${params.toString()}`);
    } catch (error: unknown) {
      console.error("Sign up error:", error);
      turnstileRef.current?.reset();
      const response = isJsonObject(error) ? error.response : undefined;
      const data = isJsonObject(response) ? response.data : undefined;
      const message = isJsonObject(data) ? data.message : undefined;
      const displayMessage =
        pickNonEmptyString(
          message,
          error instanceof Error ? error.message : undefined
        ) ?? "Failed to create account. Please try again.";
      toast.error(displayMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthSignUp = async (provider: string) => {
    setIsLoading(true);
    try {
      // Invited members arrive with redirectTo (the invite accept link) -
      // honor it for both existing and NEW users so they never land in the
      // owner-only onboarding flow.
      const redirectTo = safeRedirectPath(
        searchParams?.get("redirectTo") ?? null
      );
      await signInWithGoogle(
        redirectTo
          ? { callbackURL: redirectTo, newUserCallbackURL: redirectTo }
          : undefined
      );
    } catch (error: unknown) {
      console.error("OAuth error:", error);
      toast.error(`Failed to sign up with ${provider}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <AuthHeader
        title="Create your account"
        subtitle="Join Onchain Suite and revolutionize your marketing"
      />

      <OAuthButtons onOAuthSignIn={handleOAuthSignUp} isLoading={isLoading} />

      <div className="my-6">
        <FormDivider />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.7 }}
      >
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Name Fields */}
            <div className="grid gap-4 sm:grid-cols-2">
              <InputFormField
                form={form}
                name="firstName"
                placeholder="First name"
                label="First Name"
                icon={UserIcon}
                required
              />

              <InputFormField
                form={form}
                name="lastName"
                placeholder="Last name"
                label="Last Name"
                icon={UserIcon}
                required
              />
            </div>

            <InputFormField
              form={form}
              name="email"
              placeholder="Email"
              icon={EnvelopeIcon}
              type="email"
              label="Email Address"
              required
            />

            {/* Password Field */}
            <div className="space-y-2">
              <PasswordField
                control={form.control}
                name="password"
                label="Password"
                placeholder="Create a password"
              />
              <PasswordStrengthIndicator password={password ?? ""} />
            </div>

            {/* Confirm Password Field */}
            <PasswordField
              control={form.control}
              name="confirmPassword"
              label="Confirm Password"
              placeholder="Confirm your password"
            />

            {/* Terms and Marketing Checkboxes */}
            <div className="space-y-3">
              <CheckboxFormField
                form={form}
                name="acceptTerms"
                label={
                  <>
                    I agree to the{" "}
                    <a
                      href={LEGAL_ROUTES.TERMS}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link hover:underline"
                    >
                      Terms of Service
                    </a>{" "}
                    and{" "}
                    <a
                      href={LEGAL_ROUTES.PRIVACY}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link hover:underline"
                    >
                      Privacy Policy
                    </a>
                  </>
                }
              />

              <CheckboxFormField
                form={form}
                name="marketingEmails"
                label="I'd like to receive marketing emails about Onchain Suite
                      updates and features"
              />
            </div>

            <TurnstileWidget
              ref={turnstileRef}
              action="signup"
              onVerify={setCaptchaToken}
              className="flex justify-center"
            />

            <LoadingButton isLoading={isLoading} disabled={isLoading}>
              Create Account
            </LoadingButton>
          </form>
        </Form>
      </motion.div>

      <AuthLink
        text="Already have an account?"
        linkText="Sign in"
        onClick={onSwitchToSignIn}
      />
    </>
  );
}
