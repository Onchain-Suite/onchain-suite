"use client";

import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { formatCount } from "@/utils/number-format";

import { TagMembersPager } from "@/audience/components/audience-tags/tag-members-pager";
import { MemberTable } from "@/audience/components/member-table";
import { useAudienceTagMembers } from "@/audience/hooks/use-audience-tags-members";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");

interface TagDetailViewProps {
  tag: string;
  onBack: () => void;
}

/** A tag's in-page member detail: header, member table and pager. */
export function TagDetailView({ tag, onBack }: TagDetailViewProps) {
  const { query, page, setPage, members, total, totalPages } =
    useAudienceTagMembers(tag);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Back to tags
      </button>
      <div>
        <h2 className="flex flex-wrap items-baseline gap-2 text-xl font-semibold tracking-tight text-foreground">
          {tag}
          <span className="text-sm font-normal text-muted-foreground">
            Tag · {formatCount(total)} contact{total === 1 ? "" : "s"}
          </span>
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Every wallet with this tag. Addresses show only for imported contacts
          - ZK-linked emails stay protected, so you can message them without
          ever seeing who they are.
        </p>
      </div>
      {query.isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Loading contacts...
        </div>
      ) : query.isError ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">
            We couldn&apos;t load contacts for this tag.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-3 rounded-lg"
            onClick={() => query.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : members.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          No contacts carry this tag yet.
        </div>
      ) : (
        <>
          <MemberTable members={members} />
          <TagMembersPager
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
