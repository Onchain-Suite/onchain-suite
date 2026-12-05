"use client";

import { SignInForm } from "@/features/core/auth/components";
import { AuthLayout } from "@/features/core/auth/components/shared";

interface SignInPageProps {
  onSwitchToSignUp: () => void;
  onSwitchToForgotPassword: () => void;
}

export default function SignInPage({
  onSwitchToSignUp,
  onSwitchToForgotPassword,
}: SignInPageProps) {
  return (
    <AuthLayout>
      <SignInForm
        onSwitchToSignUp={onSwitchToSignUp}
        onSwitchToForgotPassword={onSwitchToForgotPassword}
      />
    </AuthLayout>
  );
}
