"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";
import { motion } from "framer-motion";
import type { IconType } from "react-icons";
import { FcGoogle } from "react-icons/fc";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { LEGAL_ROUTES } from "@/config/app-routes";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

interface OAuthButtonsProps {
  onOAuthSignIn: (provider: string) => Promise<void>;
  isLoading: boolean;
  delay?: number;
}

interface OAuthProvider {
  name: string;
  icon: IconType;
  color: string;
  bg: string;
}

const oauthProviders = [
  {
    name: "Google",
    icon: FcGoogle,
    color: "",
    bg: "hover:bg-brand-subtle",
  },
] satisfies OAuthProvider[];

export function OAuthButtons({
  onOAuthSignIn,
  isLoading,
  delay = 0.2,
}: OAuthButtonsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="space-y-3"
    >
      {oauthProviders.map((provider, index) => {
        const ProviderIcon = provider.icon;

        return (
          <motion.div
            key={provider.name}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: delay + 0.1 + index * 0.1 }}
          >
            <Button
              variant="outline"
              className={`h-12 w-full ${provider.bg} group transition-all duration-200 ${
                isLoading ? "opacity-50 cursor-not-allowed" : ""
              }`}
              onClick={() => onOAuthSignIn(provider.name)}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <ArrowPathIcon
                    aria-hidden="true"
                    className="text-muted-foreground mr-3 h-5 w-5 animate-spin"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  <ProviderIcon
                    className={`mr-3 h-5 w-5 ${provider.color} transition-transform group-hover:scale-110`}
                  />
                  Continue with {provider.name}
                </>
              )}
            </Button>
          </motion.div>
        );
      })}
      {/* Google sign-up has no terms checkbox, so continuing IS the
          acceptance: the backend stamps termsAcceptedAt on an account created
          this way. Keep this line directly under the button. */}
      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        By continuing with Google, you agree to our{" "}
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
      </p>
    </motion.div>
  );
}
