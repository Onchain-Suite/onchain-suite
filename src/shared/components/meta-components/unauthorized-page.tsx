import { AmbientLighting } from "./unauthorized/ambient-lighting";
import { AuthSteps } from "./unauthorized/auth-steps";
import { ContactMethods } from "./unauthorized/contact-methods";
import { PrimaryActions } from "./unauthorized/primary-actions";
import { SecurityInfo } from "./unauthorized/security-info";
import { SecurityShield } from "./unauthorized/security-shield";
import { UnauthorizedBackground } from "./unauthorized/unauthorized-background";
import { UnauthorizedMessage } from "./unauthorized/unauthorized-message";

/** Server-rendered composition; only the animated leaves are client code. */
export default function UnauthorizedPage() {
  return (
    <div className="from-background via-background relative flex min-h-screen items-center justify-center overflow-hidden bg-linear-to-br to-warning/5">
      <UnauthorizedBackground />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <SecurityShield />
          <UnauthorizedMessage />
          <AuthSteps />
          <PrimaryActions />
          <ContactMethods />
          <SecurityInfo />
        </div>
      </div>

      <AmbientLighting />
    </div>
  );
}
