import type { ReactNode } from "react";

interface OAuthShellProps {
  title: string;
  subtitle?: ReactNode;
  children?: ReactNode;
}

interface OAuthSpinnerProps {
  label: string;
}

/** The card every hosted-MCP sign-in step renders in. */
export function OAuthShell({ title, subtitle, children }: OAuthShellProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <h1 className="text-lg font-semibold text-foreground">{title}</h1>
        {subtitle ? (
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
        {children}
      </div>
    </main>
  );
}

export function OAuthSpinner({ label }: OAuthSpinnerProps) {
  return (
    <OAuthShell title={label}>
      <div
        aria-hidden
        className="mx-auto mt-6 h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary"
      />
    </OAuthShell>
  );
}

/** The `oauth_query` the backend signed: the page's whole query string. */
export function currentOAuthQuery(): string {
  return typeof window === "undefined"
    ? ""
    : window.location.search.replace(/^\?/, "");
}
