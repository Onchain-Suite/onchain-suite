import AuthContainer from "@/features/core/auth/pages";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  return <AuthContainer initialView="signin" />;
}
