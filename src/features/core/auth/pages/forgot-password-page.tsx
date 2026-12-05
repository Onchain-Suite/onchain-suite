"use client";

import { ForgotPasswordForm } from "@/features/core/auth/components";
import { AuthLayout } from "@/features/core/auth/components/shared";

interface ForgotPasswordPageProps {
  onSwitchToSignIn: () => void;
}

export default function ForgotPasswordPage({
  onSwitchToSignIn,
}: ForgotPasswordPageProps) {
  return (
    <AuthLayout>
      <ForgotPasswordForm onSwitchToSignIn={onSwitchToSignIn} />
    </AuthLayout>
  );
}
