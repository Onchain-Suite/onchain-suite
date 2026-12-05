"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { audienceQueries } from "@/audience/audience.service";
import { toDetailMemberFromProfile } from "@/audience/components/member-table";
import { parseTagMembersPage } from "@/audience/utils/audience-tags";

/** One page of the contacts carrying `tag`, paginated at the source. */
export function useAudienceTagMembers(tag: string) {
  const [page, setPage] = useState(1);
  const query = useQuery(audienceQueries.tagMembers(tag, page));

  const detail = useMemo(() => {
    const parsed = parseTagMembersPage(query.data);
    return {
      members: parsed.items.map(toDetailMemberFromProfile),
      total: parsed.total,
      totalPages: Math.max(1, parsed.totalPages),
    };
  }, [query.data]);

  return { query, page, setPage, ...detail };
}
