"use client";

import { SignUpForm } from "@/features/core/auth/components";
import { AuthLayout } from "@/features/core/auth/components/shared";

interface SignUpPageProps {
  onSwitchToSignIn: () => void;
}

export default function SignUpPage({ onSwitchToSignIn }: SignUpPageProps) {
  return (
    <AuthLayout>
      <SignUpForm onSwitchToSignIn={onSwitchToSignIn} />
    </AuthLayout>
  );
}
