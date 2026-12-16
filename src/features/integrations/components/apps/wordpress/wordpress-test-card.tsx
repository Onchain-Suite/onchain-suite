"use client";

import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { CopyButton } from "@/components/common/copy-button";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";

import { formatRelativeTime } from "@/lib/date";

import type { WordPressTestSummary } from "@/integrations/contracts";
import {
  wordpressOptInText,
  wordpressPluginLabel,
  wordpressTestFindings,
  wordpressUrlWith,
} from "@/integrations/utils/wordpress";

export interface WordPressTestCardProps {
  url: string;
  test: WordPressTestSummary | null;
  checking: boolean;
  onCheckAgain: () => void;
}

function TestResult({ test }: { test: WordPressTestSummary }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line-subtle bg-card p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium text-foreground">
          {test.formName ?? `Form ${test.formKey}`}
        </span>
        <Badge variant={test.wouldStore ? "success-light" : "warning-light"}>
          {test.wouldStore ? "Would be saved" : "Would be refused"}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        {wordpressPluginLabel(test.plugin)}, form key{" "}
        <code className="text-foreground">{test.formKey}</code>
        {test.at ? `, ${formatRelativeTime(test.at)}` : ""}
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {wordpressTestFindings(test).map((f) => (
          <li
            key={f.label}
            className={`inline-flex items-center gap-1 ${f.found ? "text-foreground" : "text-muted-foreground"}`}
          >
            <Icon
              icon={f.found ? CheckmarkCircle02Icon : Cancel01Icon}
              className={`size-3.5 ${f.found ? "text-success" : ""}`}
            />
            {f.label} {f.found ? "found" : "not found"}
          </li>
        ))}
      </ul>
      {test.wouldStore ? null : (
        <p className="text-xs text-warning">
          A real submission like this has neither an email nor a wallet, so it
          would be refused. Name your email or wallet field email or wallet in
          the plugin.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {wordpressOptInText(test.optIn)}
      </p>
      {test.fieldKeys.length > 0 ? (
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">
            Fields received (names only, never values)
          </span>
          <div className="flex flex-wrap gap-1">
            {test.fieldKeys.map((k) => (
              <Badge key={k} variant="outline" className="font-mono">
                {k}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Send a test from the plugin before going live: `?test=1` on the URL makes
 * a submission a dry run that stores nothing, and we show what it found.
 */
export function WordPressTestCard({
  url,
  test,
  checking,
  onCheckAgain,
}: WordPressTestCardProps) {
  const testUrl = wordpressUrlWith(url, { test: true });
  return (
    <section aria-label="Send a test" className="flex flex-col gap-2">
      <div>
        <h3 className="text-sm font-medium text-foreground">Send a test</h3>
        <p className="text-xs text-muted-foreground">
          Paste this test URL into the plugin instead, submit your form once,
          then check here. A test stores nothing. Switch the plugin back to the
          normal URL afterwards.
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs text-foreground">
          {testUrl}
        </code>
        <CopyButton value={testUrl} label="Copy test URL" />
      </div>
      {test ? (
        <TestResult test={test} />
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          No test received yet.
        </p>
      )}
      <Button
        size="sm"
        variant="outline"
        className="self-start"
        disabled={checking}
        onClick={onCheckAgain}
      >
        {checking ? "Checking…" : "Check again"}
      </Button>
    </section>
  );
}
