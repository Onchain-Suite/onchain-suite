import type { ReactNode } from "react";

import {
  BlockList,
  renderBlocks,
} from "@/features/website/onchain-suite/components/retention-playbook/blocks/block-list";
import { ChapterHead } from "@/features/website/onchain-suite/components/retention-playbook/chapter-head";
import { RichText } from "@/features/website/onchain-suite/components/retention-playbook/rich-text";
import { UI } from "@/features/website/onchain-suite/data/retention-playbook";
import type {
  Chapter,
  ChapterSection,
} from "@/features/website/onchain-suite/types/retention-playbook";
import { createGlossaryTracker } from "@/features/website/onchain-suite/utils/glossary-marker";
import { sectionAnchor } from "@/features/website/onchain-suite/utils/playbook-toc";

function SectionBody({ section }: { section: ChapterSection }) {
  // One tracker per section: a term is underlined on its first use here.
  const g = createGlossaryTracker();
  if (section.whw) {
    // Eager, in reading order: What, then How, then Why.
    const what = g.mark(section.whw.what);
    const how = renderBlocks(section.whw.how, g);
    const why = g.mark(section.whw.why);
    return (
      <div className="rp-whw">
        <div className="rp-whw-row">
          <p className="rp-whw-k">{UI.what}</p>
          <div className="rp-whw-v">
            <p className="rp-p">
              <RichText segments={what} />
            </p>
          </div>
        </div>
        <div className="rp-whw-row">
          <p className="rp-whw-k">{UI.how}</p>
          <div className="rp-whw-v">{how}</div>
        </div>
        <div className="rp-whw-row">
          <p className="rp-whw-k">{UI.why}</p>
          <div className="rp-whw-v">
            <p className="rp-p">
              <RichText segments={why} />
            </p>
          </div>
        </div>
      </div>
    );
  }
  return <BlockList blocks={section.blocks ?? []} g={g} />;
}

/** One page of the playbook: its opening, its lead paragraphs, then its sections. */
export function ChapterShell({
  chapter,
  footer,
  action,
  showHead = true,
}: {
  chapter: Chapter;
  footer?: ReactNode;
  /** Rendered under the standfirst, when the head is shown. */
  action?: ReactNode;
  /** False on the landing page, where the hero is the title. */
  showHead?: boolean;
}) {
  const titleId = `${chapter.id}-title`;
  const tldrTracker = createGlossaryTracker();
  const tldr = chapter.tldr?.map((p) => ({
    key: p,
    segments: tldrTracker.mark(p),
  }));
  return (
    <article id={chapter.id} className="rp-chapter" aria-labelledby={titleId}>
      {showHead && <ChapterHead chapter={chapter} action={action} />}

      {tldr && (
        <div className="rp-lead">
          {tldr.map((p) => (
            <p key={p.key} className="rp-p">
              <RichText segments={p.segments} />
            </p>
          ))}
        </div>
      )}

      {chapter.intro && (
        <div className="rp-intro">
          <BlockList blocks={chapter.intro} g={createGlossaryTracker()} />
        </div>
      )}

      {chapter.sections.map((s) => {
        const id = sectionAnchor(chapter.id, s.id);
        return (
          <section
            key={s.id}
            id={id}
            className="rp-sec2"
            aria-labelledby={`${id}-h`}
          >
            <h2 className="rp-h3x" id={`${id}-h`} tabIndex={-1} data-jump-focus>
              {s.title}
            </h2>
            <SectionBody section={s} />
          </section>
        );
      })}
      {footer}
    </article>
  );
}
