"use client";

import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  type ChangeEvent,
  type RefObject,
  useEffect,
  useReducer,
  useRef,
} from "react";
import { toast } from "sonner";

import { organizationQueries } from "@/services/organization.service";
import { useStableCallback } from "@/hooks/client/use-stable-callback";
import { authClient } from "@/lib/auth-client";
import { getSelectedOrganizationId } from "@/lib/utils";

import {
  LOGO_FILE_SIZE_ERROR,
  LOGO_NO_ORG_ERROR,
  LOGO_UPLOAD_CLOSE_DELAY_MS,
} from "../constants/logo-upload";
import type { LogoUploadType } from "../types/logo-upload";
import {
  buildBrandingPatch,
  extractUploadErrorMessage,
  isLogoFileTooLarge,
  mergeBrandingEnvelope,
  uploadPercent,
  validateLogoSelection,
} from "../utils/logo-upload";
import {
  INITIAL_LOGO_UPLOAD_STATE,
  logoUploadReducer,
} from "../utils/logo-upload-state";
import { useObjectUrl } from "./use-object-url";

export interface UseLogoUploadParams {
  logoType: LogoUploadType;
  /** The dialog's open-state setter. */
  onOpenChange: (open: boolean) => void;
  onUploaded?: (payload?: unknown) => void | Promise<void>;
}

export interface UseLogoUploadResult {
  file: File | null;
  previewUrl: string | null;
  saving: boolean;
  progress: number;
  success: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  browse: () => void;
  cancel: () => void;
  selectFile: (event: ChangeEvent<HTMLInputElement>) => void;
  upload: () => Promise<void>;
}

/**
 * Picks, validates and uploads one brand logo. A fresh dialog starts from the
 * initial state because the owner remounts the panel (`key`) per open/type.
 */
export function useLogoUpload({
  logoType,
  onOpenChange,
  onUploaded,
}: UseLogoUploadParams): UseLogoUploadResult {
  const [state, dispatch] = useReducer(
    logoUploadReducer,
    INITIAL_LOGO_UPLOAD_STATE
  );
  const { file, saving, progress, success } = state;
  const inputRef = useRef<HTMLInputElement>(null);
  const uploading = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const { data: session } = authClient.useSession();
  const queryClient = useQueryClient();
  const previewUrl = useObjectUrl(file);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const clearInput = () => {
    if (inputRef.current) inputRef.current.value = "";
  };

  const browse = useStableCallback(() => inputRef.current?.click());
  const cancel = useStableCallback(() => onOpenChange(false));

  const selectFile = useStableCallback((e: ChangeEvent<HTMLInputElement>) => {
    const [selected] = e.target.files ?? [];
    if (!selected) return;
    const error = validateLogoSelection(selected, logoType);
    if (error) {
      toast.error(error);
      clearInput();
      return;
    }
    dispatch({ type: "select", file: selected });
  });

  const mergeBrandingPreview = (payload: unknown) => {
    const patch = buildBrandingPatch(payload, logoType);
    if (!patch) return;
    queryClient.setQueryData(
      organizationQueries.branding().queryKey,
      (current) => mergeBrandingEnvelope(current, patch)
    );
  };

  const upload = useStableCallback(async () => {
    // A ref, not `saving`: state is stale for a second call before re-render.
    if (!file || uploading.current) return;
    if (isLogoFileTooLarge(file)) {
      toast.error(LOGO_FILE_SIZE_ERROR);
      return;
    }

    uploading.current = true;
    dispatch({ type: "start" });
    const formData = new FormData();
    formData.append("file", file);

    try {
      const activeOrgId =
        getSelectedOrganizationId() ?? session?.session?.activeOrganizationId;
      if (!activeOrgId) {
        toast.error(LOGO_NO_ORG_ERROR);
        dispatch({ type: "failed" });
        return;
      }

      // axios sets the multipart Content-Type (with boundary) itself; setting
      // it by hand would drop the boundary. The custom proxy route avoids
      // rewrite issues.
      const response = await axios.post(
        `/api/upload/logo/${logoType}`,
        formData,
        {
          headers: { "x-org-id": activeOrgId },
          onUploadProgress: (event) => {
            const total = event.total ?? file.size;
            dispatch({
              type: "progress",
              value: uploadPercent(event.loaded, total),
            });
          },
        }
      );

      toast.success("Logo uploaded successfully");

      // Update the logo across the app without reload.
      mergeBrandingPreview(response.data);
      // Not awaited: the dialog shouldn't wait on the refetch.
      queryClient.invalidateQueries({
        queryKey: organizationQueries.branding().queryKey,
      });
      await onUploaded?.(response.data);

      closeTimer.current = setTimeout(() => {
        onOpenChange(false);
        dispatch({ type: "settled" });
      }, LOGO_UPLOAD_CLOSE_DELAY_MS);

      dispatch({ type: "succeeded" });
    } catch (error) {
      console.error("Upload error object:", error);
      const axiosErr = axios.isAxiosError(error) ? error : undefined;
      if (axiosErr?.response) {
        console.error(
          "Upload error response status:",
          axiosErr.response.status
        );
        console.error("Upload error response data:", axiosErr.response.data);
      }
      toast.error(extractUploadErrorMessage(error));
      dispatch({ type: "failed" });
    } finally {
      uploading.current = false;
    }
  });

  return {
    file,
    previewUrl,
    saving,
    progress,
    success,
    inputRef,
    browse,
    cancel,
    selectFile,
    upload,
  };
}
