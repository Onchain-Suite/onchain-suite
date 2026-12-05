import { memo } from "react";

import { CopyButton } from "@/components/common/copy-button";

import { RegionHeading } from "@/audience/components/profile-detail/region-heading";
import {
  formatAttributeValue,
  isAddressLike,
  prettifyKey,
  shortenWallet,
} from "@/audience/utils";

interface AttributeRowProps {
  label: string;
  value: unknown;
}

const AttributeRow = memo(function AttributeRow({
  label,
  value,
}: AttributeRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{prettifyKey(label)}</dt>
      <dd className="flex min-w-0 items-center gap-1 text-right font-medium text-foreground">
        {isAddressLike(value) ? (
          <>
            <code className="font-mono text-xs text-foreground" title={value}>
              {shortenWallet(value)}
            </code>
            <CopyButton value={value} label="Copy address" />
          </>
        ) : (
          <span className="truncate" title={formatAttributeValue(value)}>
            {formatAttributeValue(value) || "-"}
          </span>
        )}
      </dd>
    </div>
  );
});

interface AttributesTabProps {
  isLoading: boolean;
  attributes: Array<[string, unknown]>;
}

export const AttributesTab = memo(function AttributesTab({
  isLoading,
  attributes,
}: AttributesTabProps) {
  return (
    <div>
      <RegionHeading
        title="Attributes"
        description="Traits derived from this wallet's onchain behavior and enrichment."
      />
      {isLoading ? (
        <div className="space-y-3">
          <div className="h-6 w-full rounded skeleton-wave" />
          <div className="h-6 w-full rounded skeleton-wave" />
          <div className="h-6 w-2/3 rounded skeleton-wave" />
        </div>
      ) : attributes.length > 0 ? (
        <dl className="divide-y divide-border">
          {attributes.map(([key, value]) => (
            <AttributeRow key={key} label={key} value={value} />
          ))}
        </dl>
      ) : (
        <div className="text-sm text-muted-foreground">
          No attributes recorded yet - run enrichment to derive onchain traits
        </div>
      )}
    </div>
  );
});
