import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProtocolTemplatesList } from "./protocol-templates-list";
import { contactFieldsService } from "@/features/automation/contact-fields.service";

vi.mock("@/features/automation/contact-fields.service", () => ({
  contactFieldsService: { list: vi.fn() },
}));

const list = vi.mocked(contactFieldsService.list);

const renderList = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ProtocolTemplatesList onApply={() => {}} />
    </QueryClientProvider>
  );

describe("ProtocolTemplatesList: Activation nudges", () => {
  beforeEach(() => list.mockReset());

  it("is hidden on an older backend (GET /contact-fields 404s)", async () => {
    list.mockResolvedValue(null);
    renderList();
    await waitFor(() => expect(list).toHaveBeenCalled());
    // Settle the query, then: other templates render; the one whose waits
    // need custom events does not.
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText("Whale Wallet VIP Nurture")).toBeInTheDocument();
    expect(screen.queryByText("Activation nudges")).not.toBeInTheDocument();
  });

  it("is offered once the backend answers GET /contact-fields", async () => {
    list.mockResolvedValue([]);
    renderList();
    expect(await screen.findByText("Activation nudges")).toBeInTheDocument();
  });
});
