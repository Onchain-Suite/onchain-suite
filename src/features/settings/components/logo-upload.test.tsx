import type * as ReactQuery from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import type { MouseEvent, MouseEventHandler, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authClient } from "@/lib/auth-client";

import LogoUpload from "./logo-upload";

// Mock axios
vi.mock("axios");

// Mock authClient
vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: vi.fn(),
  },
}));

interface MotionDivStubProps {
  children?: ReactNode;
  className?: string;
  onClick?: MouseEventHandler<HTMLDivElement>;
  whileHover?: unknown;
  [key: string]: unknown;
}

interface DialogStubProps {
  children?: ReactNode;
  open?: boolean;
}

interface ButtonStubProps {
  children?: ReactNode;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  className?: string;
}

interface ProgressStubProps {
  value?: number;
  className?: string;
}

// Mock motion to avoid animation issues
vi.mock("motion/react", () => ({
  motion: {
    div: ({
      children,
      className,
      onClick,
      whileHover: _whileHover,
      ...props
    }: MotionDivStubProps) => (
      <div
        className={className}
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={(e) => {
          if (!onClick) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick(e as unknown as MouseEvent<HTMLDivElement>);
          }
        }}
        {...props}
      >
        {children}
      </div>
    ),
  },
}));

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const setQueryData = vi.fn();
const invalidateQueries = vi.fn();
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof ReactQuery>()),
  useQueryClient: () => ({ setQueryData, invalidateQueries }),
}));

// Mock Dialog components from shadcn/ui
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: DialogStubProps) =>
    open ? <div>{children}</div> : null,
  DialogContent: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogTitle: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogDescription: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogFooter: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
}));

// Mock Button
vi.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, className }: ButtonStubProps) => (
    <button onClick={onClick} disabled={disabled} className={className}>
      {children}
    </button>
  ),
}));

// Mock Progress
vi.mock("@/components/ui/progress", () => ({
  Progress: ({ value, className }: ProgressStubProps) => (
    <div className={className} data-testid="progress" data-value={value} />
  ),
}));

describe("LogoUpload Component", () => {
  const setShowLogoUploadModal = vi.fn();
  const mockedUseSession = vi.mocked(authClient.useSession);
  const mockedAxiosPost = vi.mocked(axios.post);

  beforeEach(() => {
    vi.resetAllMocks();
    mockedUseSession.mockReturnValue({
      data: {
        session: {
          activeOrganizationId: "org-123",
        },
      },
    } as unknown as ReturnType<typeof authClient.useSession>);
  });

  it("should render correctly when open", () => {
    render(
      <LogoUpload
        showLogoUploadModal={true}
        setShowLogoUploadModal={setShowLogoUploadModal}
        logoUploadType="primary"
      />
    );

    expect(screen.getByText(/Upload primary logo/i)).toBeInTheDocument();
    expect(
      screen.getByText(/SVG, PNG, or JPG up to 100MB/i)
    ).toBeInTheDocument();
  });

  it("should handle file selection", () => {
    render(
      <LogoUpload
        showLogoUploadModal={true}
        setShowLogoUploadModal={setShowLogoUploadModal}
        logoUploadType="primary"
      />
    );

    const file = new File(["dummy content"], "logo.png", { type: "image/png" });
    // Input is hidden, so we select it by selector
    const input = document.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;

    if (input) {
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByText("logo.png")).toBeInTheDocument();
    } else {
      throw new Error("File input not found");
    }
  });

  it("should upload file successfully", async () => {
    mockedAxiosPost.mockResolvedValue({
      data: { success: true },
    } as unknown as Awaited<ReturnType<typeof axios.post>>);

    render(
      <LogoUpload
        showLogoUploadModal={true}
        setShowLogoUploadModal={setShowLogoUploadModal}
        logoUploadType="primary"
      />
    );

    const file = new File(["dummy content"], "logo.png", { type: "image/png" });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[0], { target: { files: [file] } });

    const uploadButton = screen.getByText("Upload logo");
    fireEvent.click(uploadButton);

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        "/api/upload/logo/primary",
        expect.any(FormData),
        expect.objectContaining({
          headers: expect.objectContaining({
            "x-org-id": "org-123",
          }),
        })
      );
    });
  });

  it("keeps Cancel enabled, and Upload locked, once the upload has succeeded", async () => {
    mockedAxiosPost.mockResolvedValue({
      data: { success: true },
    } as unknown as Awaited<ReturnType<typeof axios.post>>);

    render(
      <LogoUpload
        showLogoUploadModal={true}
        setShowLogoUploadModal={setShowLogoUploadModal}
        logoUploadType="primary"
      />
    );

    const file = new File(["dummy content"], "logo.png", { type: "image/png" });
    fireEvent.change(document.querySelectorAll('input[type="file"]')[0], {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByText("Upload logo"));

    await waitFor(() =>
      expect(screen.queryByText("logo.png")).not.toBeInTheDocument()
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Upload logo" })).toBeDisabled();
  });

  it("should merge logoPreview data into the branding cache after upload", async () => {
    mockedAxiosPost.mockResolvedValue({
      data: {
        type: "primary",
        url: "/uploads/primary-logo.png",
        logoPreview: {
          primaryUrl: "/uploads/primary-logo.png",
          darkUrl: "/uploads/dark-logo.png",
          faviconUrl: "/uploads/favicon.png",
        },
      },
    } as unknown as Awaited<ReturnType<typeof axios.post>>);

    render(
      <LogoUpload
        showLogoUploadModal={true}
        setShowLogoUploadModal={setShowLogoUploadModal}
        logoUploadType="primary"
      />
    );

    const file = new File(["dummy content"], "logo.png", { type: "image/png" });
    const input = document.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByText("Upload logo"));

    await waitFor(() => {
      expect(setQueryData).toHaveBeenCalledWith(
        ["organization", "branding"],
        expect.any(Function)
      );
    });

    // The optimistic updater must merge into the `{ success, data }` envelope
    // (readBrandingData only looks at `data`).
    const updaterCall = setQueryData.mock.calls.find(
      (call) => typeof call[1] === "function"
    );
    const updater = updaterCall?.[1] as (current: unknown) => unknown;
    expect(
      updater({
        success: true,
        data: { brandColor: "#123456" },
      })
    ).toEqual({
      success: true,
      data: {
        brandColor: "#123456",
        logoPreview: {
          primaryUrl: "/uploads/primary-logo.png",
          darkUrl: "/uploads/dark-logo.png",
          faviconUrl: "/uploads/favicon.png",
        },
        primaryLogoUrl: "/uploads/primary-logo.png",
      },
    });
    // Then refetch so the server's saved branding wins.
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["organization", "branding"],
    });
  });
});
