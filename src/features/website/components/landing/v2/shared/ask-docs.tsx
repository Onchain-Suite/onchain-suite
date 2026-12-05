"use client";

import { useState } from "react";

import { MagnifyingGlassIcon } from "@/website/components/landing/v2/shared/icons";
import { DOCS_URL } from "@/website/constants/landing-links";

/** Ask-the-docs search box: hands the query to the docs site in a new tab. */
export function AskDocs() {
  const [query, setQuery] = useState("");
  const ask = (q: string) => {
    const value = q.trim();
    const target = value
      ? `${DOCS_URL}/?q=${encodeURIComponent(value)}`
      : DOCS_URL;
    if (typeof window !== "undefined")
      window.open(target, "_blank", "noopener,noreferrer");
  };
  return (
    <div className="card w-full max-w-xl p-4 sm:p-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(query);
        }}
        className="flex items-center gap-2 rounded-xl border px-3 py-2"
        style={{ borderColor: "var(--line)" }}
      >
        <MagnifyingGlassIcon
          className="h-4 w-4 shrink-0 t-muted2"
          aria-hidden="true"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="How do I trigger a message on a swap?"
          aria-label="Ask the docs"
          className="min-w-0 flex-1 bg-transparent text-[14px] text-[color:var(--ink)] outline-none placeholder:t-muted2"
        />
        <button
          type="submit"
          className="shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium text-white transition-colors"
          style={{ background: "var(--acc)" }}
        >
          Ask
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {[
          "Which chains do you index?",
          "How is identity resolved?",
          "Do you replace my ESP?",
        ].map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => ask(chip)}
            className="rounded-lg border px-2.5 py-1.5 text-[12.5px] t-muted transition-colors hover:text-[color:var(--acc)]"
            style={{ borderColor: "var(--line)" }}
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
