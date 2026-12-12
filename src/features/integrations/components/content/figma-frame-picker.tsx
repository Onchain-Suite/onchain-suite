"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import { NotAvailable } from "../apps/not-available";
import { ContentConnect } from "./content-gate";
import { ImportProgress } from "./import-progress";
import { appsKeys } from "@/integrations/apps.queries";
import type { FigmaFrame, FigmaScale } from "@/integrations/contracts";
import { figmaService } from "@/integrations/figma.service";
import { useAbortableImport } from "@/integrations/hooks/use-abortable-import";
import { useConnections } from "@/integrations/hooks/use-connections";
import type { ContentImage } from "@/integrations/types/content-image";
import {
  isNotDeployed,
  isReconnectRequired,
  needsConnect,
} from "@/integrations/utils/connection-errors";
import { importFailure } from "@/integrations/utils/content-errors";
import { framesByPage, linkedFrame } from "@/integrations/utils/content-import";
import { checkFigmaLink } from "@/integrations/utils/figma-link";

const SCALES: readonly FigmaScale[] = [1, 2];

export interface FigmaFramePickerProps {
  onInsert: (image: ContentImage) => void;
  onBeforeLeave?: () => Promise<boolean>;
}

/**
 * Paste a Figma file link, pick a frame (grouped by page) and a scale, and
 * import it. The link is checked before any request; the import has a Cancel
 * that aborts it.
 */
export function FigmaFramePicker({
  onInsert,
  onBeforeLeave,
}: FigmaFramePickerProps) {
  const { organizationId } = useConnections();
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [chosen, setPicked] = useState<FigmaFrame | null>(null);
  const [scale, setScale] = useState<FigmaScale>(2);
  const { state, run, cancel } = useAbortableImport((img) =>
    onInsert({ ...img, alt: img.name ?? picked?.name ?? "" })
  );

  const frames = useQuery({
    queryKey: appsKeys.figmaFrames(organizationId, fileUrl ?? ""),
    queryFn: ({ signal }) =>
      figmaService.frames(fileUrl ?? "", signal, organizationId ?? undefined),
    enabled: Boolean(fileUrl),
    retry: false,
    staleTime: 60_000,
  });
  const pages = useMemo(
    () => framesByPage(frames.data?.frames ?? []),
    [frames.data]
  );
  // Until someone picks, the frame the link points at is picked for them.
  const picked = useMemo(
    () => chosen ?? linkedFrame(frames.data?.frames ?? [], nodeId),
    [chosen, frames.data, nodeId]
  );

  const find = () => {
    const check = checkFigmaLink(link);
    if (!check.ok) {
      setLinkError(check.reason);
      return;
    }
    setLinkError(null);
    setPicked(null);
    setNodeId(check.nodeId);
    setFileUrl(check.url);
  };

  const { error } = frames;
  if (error && isNotDeployed(error)) return <NotAvailable name="Figma" />;
  if (error && needsConnect(error)) {
    return (
      <ContentConnect
        id="figma"
        name="Figma"
        onBeforeLeave={onBeforeLeave}
        reconnect={isReconnectRequired(error)}
      />
    );
  }
  if (state.status === "running" && picked) {
    return (
      <ImportProgress
        label={`Rendering “${picked.name}” from Figma…`}
        onCancel={cancel}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          find();
        }}
      >
        <Input
          aria-label="Figma file link"
          placeholder="https://www.figma.com/design/…"
          value={link}
          aria-invalid={Boolean(linkError) || undefined}
          onChange={(e) => setLink(e.target.value)}
        />
        <Button
          type="submit"
          size="sm"
          className="h-9"
          disabled={frames.isFetching}
        >
          Find frames
        </Button>
      </form>
      {linkError ? (
        <p className="text-xs text-destructive" role="alert">
          {linkError}
        </p>
      ) : null}

      {!fileUrl ? (
        <p className="text-xs text-muted-foreground">
          In Figma, click Share, then Copy link, and paste it here.
        </p>
      ) : frames.isLoading ? (
        <Skeleton className="h-40 w-full rounded-lg" />
      ) : error ? (
        <p className="text-sm text-destructive" role="alert">
          {importFailure(error).message}
        </p>
      ) : pages.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          This file has no frames to import.
        </p>
      ) : (
        <div className="flex max-h-[45vh] flex-col gap-3 overflow-y-auto pr-1">
          <p className="text-xs text-muted-foreground">
            {frames.data?.fileName}
          </p>
          {pages.map((p) => (
            <section
              key={p.page}
              aria-label={p.page}
              className="flex flex-col gap-1.5"
            >
              <h3 className="text-xs font-medium text-foreground">{p.page}</h3>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {p.frames.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      aria-pressed={picked?.id === f.id}
                      onClick={() => setPicked(f)}
                      className="flex w-full flex-col gap-1 rounded-lg border border-border p-1.5 text-left transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary/30"
                    >
                      {f.thumbnailUrl ? (
                        <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element -- short-lived Figma render, not worth the image optimizer */}
                          <img
                            src={f.thumbnailUrl}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="size-full object-contain"
                          />
                        </span>
                      ) : null}
                      <span className="truncate px-0.5 text-xs text-foreground">
                        {f.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {state.status === "error" ? (
        <p className="text-sm text-destructive" role="alert">
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
        <div role="group" aria-label="Scale" className="mr-auto flex gap-1">
          {SCALES.map((s) => (
            <Button
              key={s}
              size="sm"
              variant={scale === s ? "secondary" : "ghost"}
              aria-pressed={scale === s}
              onClick={() => setScale(s)}
            >
              {s}x
            </Button>
          ))}
        </div>
        <Button
          size="sm"
          disabled={!picked || !fileUrl}
          onClick={() => {
            if (!picked || !fileUrl) return;
            run((signal) =>
              figmaService.import(
                { fileUrl, frameId: picked.id, scale },
                signal,
                organizationId ?? undefined
              )
            );
          }}
        >
          {state.status === "error" && state.retryable && picked
            ? "Try again"
            : picked
              ? `Import “${picked.name}”`
              : "Pick a frame"}
        </Button>
      </div>
    </div>
  );
}
