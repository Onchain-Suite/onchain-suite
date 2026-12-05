"use client";

import {
  ArrowLeft01Icon,
  PlusSignIcon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import type {
  AudienceSegment,
  AudienceSegmentMember,
} from "../audience.service";
import { audienceService } from "../audience.service";
import {
  isRuleBasedRefusal,
  readSegmentRulesError,
  segmentRulesErrorMessage,
  segmentRulesOf,
} from "../utils/segment-rules";
import { AudienceAddContacts } from "./audience-add-contacts";
import { ListKindBadge } from "./lists/list-kind-badge";
import { SegmentRulesPanel } from "./lists/segment-rules-panel";
import {
  type DetailMember,
  MemberTable,
  toDetailMemberFromSegment,
} from "./member-table";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");
const UsersIcon = hugeicon(UserMultipleIcon, "UsersIcon");

const MEMBERS_PER_PAGE = 25;

export interface AudienceListDetailProps {
  segment: AudienceSegment;
  onBack: () => void;
}

/**
 * In-page detail for a single list/segment (reached from the Lists table).
 * Mirrors the reference: back link, a header with contact + email-reachable
 * counts, the ZK-privacy note, and the member table.
 *
 * Members come from `GET /audience/segments/{id}` (paginated); the first page
 * (up to 200) is shown here.
 */
export function AudienceListDetail({
  segment,
  onBack,
}: AudienceListDetailProps) {
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  // Rules saved from this page win over the row the page was opened with,
  // until the refetched list catches up.
  const [savedCriteria, setSavedCriteria] = useState<unknown>(undefined);

  const detailQuery = useQuery({
    queryKey: ["audience", "segment-members", segment.id, page],
    queryFn: () =>
      audienceService.getSegment(segment.id, {
        page,
        limit: MEMBERS_PER_PAGE,
      }),
    placeholderData: keepPreviousData,
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Remove one contact from this list (detaches the backing tag; the contact
  // itself is kept). Reversible - re-add from "Add contacts".
  const removeMutation = useMutation({
    mutationFn: (member: DetailMember) =>
      audienceService.removeSegmentMember(segment.id, member.id),
    onMutate: (member) => setRemovingId(member.id),
    onSuccess: (_res, member) => {
      toast.success(
        `Removed ${
          [member.name, member.email, member.walletShort].find(Boolean) ??
          "contact"
        } from ${segment.name}`
      );
      // Refresh this list's members and every list/segment count in the UI.
      queryClient.invalidateQueries({ queryKey: ["audience"] });
    },
    onError: (e) => {
      // The list gained rules since this page loaded (another tab, a
      // teammate): say why, and refresh so the remove buttons go away.
      if (isRuleBasedRefusal(e)) {
        toast.error(segmentRulesErrorMessage(readSegmentRulesError(e)));
        queryClient.invalidateQueries({ queryKey: ["audience"] });
        return;
      }
      toast.error("We couldn't remove the contact. Please try again.");
    },
    onSettled: () => setRemovingId(null),
  });

  const members = useMemo(() => {
    const raw = detailQuery.data?.members;
    const list = (raw?.data ?? raw?.items ?? []) as AudienceSegmentMember[];
    return list.map(toDetailMemberFromSegment);
  }, [detailQuery.data]);

  const rules = segmentRulesOf({
    criteria:
      savedCriteria !== undefined
        ? savedCriteria
        : (detailQuery.data?.criteria ?? segment.criteria),
  });

  const membersMeta = detailQuery.data?.members?.meta;
  const count =
    detailQuery.data?.count ??
    membersMeta?.totalItems ??
    (typeof segment.count === "number" ? segment.count : members.length);
  const totalPages = Math.max(
    1,
    membersMeta?.totalPages ?? Math.ceil(count / MEMBERS_PER_PAGE)
  );
  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Back to lists
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {segment.name}
              <ListKindBadge segment={{ criteria: rules ? { rules } : null }} />
            </h2>
            <span className="text-sm text-muted-foreground">
              List · {count.toLocaleString()} contact{count === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Every wallet in this list. Addresses show only for imported contacts
            - ZK-linked emails stay protected, so you can message them without
            ever seeing who they are.
          </p>
        </div>
        {!adding && !rules ? (
          <Button
            size="sm"
            className="shrink-0 rounded-lg"
            onClick={() => setAdding(true)}
          >
            <PlusIcon className="mr-1.5 size-4" aria-hidden="true" />
            Add contacts
          </Button>
        ) : null}
      </div>

      {rules ? (
        <SegmentRulesPanel
          segmentId={segment.id}
          segmentName={segment.name}
          rules={rules}
          onSaved={(result) => setSavedCriteria(result.criteria)}
        />
      ) : null}

      {adding && !rules ? (
        <AudienceAddContacts
          segmentId={segment.id}
          onClose={() => setAdding(false)}
        />
      ) : null}

      {detailQuery.isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Loading members...
        </div>
      ) : detailQuery.isError ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">
            We couldn&apos;t load this list&apos;s members.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-3 rounded-lg"
            onClick={() => detailQuery.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : members.length > 0 ? (
        <>
          {rules ? (
            <p className="text-sm text-muted-foreground">
              This list picks its own contacts from its rules, so they
              can&apos;t be added or removed by hand. To change who is in it,
              edit the rules or the contacts&apos; data.
            </p>
          ) : null}
          <MemberTable
            members={members}
            onRemove={rules ? undefined : (m) => removeMutation.mutate(m)}
            removingId={removingId}
          />
          {totalPages > 1 ? (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Showing {(page - 1) * MEMBERS_PER_PAGE + 1}–
                {Math.min(page * MEMBERS_PER_PAGE, count)} of{" "}
                {count.toLocaleString()}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-lg"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-lg"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <UsersIcon className="size-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">
            No members yet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {rules
              ? "Contacts appear here as soon as they match the rules."
              : "Contacts will appear here as they join."}
          </p>
        </div>
      )}
    </div>
  );
}
