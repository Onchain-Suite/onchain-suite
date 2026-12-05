import AuthContainer from "@/features/core/auth/pages";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return <AuthContainer initialView="forgot-password" />;
}
