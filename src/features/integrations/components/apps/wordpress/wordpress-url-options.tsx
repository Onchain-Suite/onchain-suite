"use client";

import { useId, useState } from "react";

import { CopyButton } from "@/components/common/copy-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  isWordPressFormKey,
  wordpressUrlWith,
} from "@/integrations/utils/wordpress";

export interface WordPressUrlOptionsProps {
  url: string;
}

/**
 * The URL with `?site=` and `?form=` filled in: name a form whose plugin
 * sends no form id, or keep two sites that share the URL apart. Names the
 * backend would refuse are left out and flagged.
 */
export function WordPressUrlOptions({ url }: WordPressUrlOptionsProps) {
  const [site, setSite] = useState("");
  const [form, setForm] = useState("");
  const ids = useId();
  const built = wordpressUrlWith(url, { site, form });
  const bad = [site, form].some(
    (v) => v.trim() && !isWordPressFormKey(v.trim())
  );

  return (
    <details className="group rounded-xl border border-line-subtle bg-card px-3 py-2">
      <summary className="cursor-pointer text-sm font-medium text-foreground">
        Several sites, or a form with no id?
      </summary>
      <div className="flex flex-col gap-3 pt-2">
        <p className="text-xs text-muted-foreground">
          Add <code>?site=</code> when several WordPress sites share this URL,
          so their forms stay apart. Add <code>?form=</code> to name a form
          whose plugin sends no form id (WPForms, Contact Form 7).
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-site`}>Site name</Label>
            <Input
              id={`${ids}-site`}
              className="h-8"
              placeholder="shop"
              value={site}
              onChange={(e) => setSite(e.target.value)}
              spellCheck={false}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-form`}>Form name</Label>
            <Input
              id={`${ids}-form`}
              className="h-8"
              placeholder="newsletter"
              value={form}
              onChange={(e) => setForm(e.target.value)}
              spellCheck={false}
            />
          </div>
        </div>
        {bad ? (
          <p className="text-xs text-destructive" role="alert">
            Use letters, numbers, dots, dashes, underscores or colons, up to 64.
          </p>
        ) : null}
        <div className="flex items-center gap-1.5">
          <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs text-foreground">
            {built}
          </code>
          <CopyButton value={built} label="Copy URL with options" />
        </div>
      </div>
    </details>
  );
}
