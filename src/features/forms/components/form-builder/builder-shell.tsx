import type { ReactNode } from "react";

interface BuilderShellProps {
  children: ReactNode;
}

/** Full-viewport overlay so the builder breaks out of the dashboard shell,
 *  matching the email campaign editor. */
export function BuilderShell({ children }: BuilderShellProps) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {children}
    </div>
  );
}
