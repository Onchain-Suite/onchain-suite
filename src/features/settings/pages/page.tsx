"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import AuditLog from "../components/audit/audit-log";
import BillingSettings from "../components/billing/billing";
import PrivacyIdentitySettings from "../components/privacy/privacy";
import ProfileSettings from "../components/profile/profile";
import RewardsSettings from "../components/rewards/rewards";
import { SendingApprovalSection } from "../components/sending-approval/sending-approval-section";
import { SettingsNav } from "../components/settings-nav";
import TeamAccessSettings from "../components/team/team";
import { useSendingApproval } from "../hooks/use-sending-approval";
import { tabs } from "../utils";
import { approvalApplies } from "../utils/sending-approval";
import CompanySettingsView from "./company-settings-view";
import { ExportRequestsPanel } from "@/features/audience/components/exports/export-requests-panel";
import { ContactFieldsManager } from "@/features/audience/components/fields/contact-fields-manager";
import { useContactFields } from "@/features/audience/hooks/use-contact-fields";
import { useMyOrgRole } from "@/shared/hooks/client/use-my-org-role";

export default function SettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabFromUrl = searchParams?.get("tab") ?? null;
  const searchParamsString = searchParams?.toString() ?? "";

  // Billing is owner-only (backend enforces with a 403; this hides the tab so
  // team members never see it). Role null (loading/unknown) counts as
  // not-owner so the tab can't flash for members.
  const { role } = useMyOrgRole();
  const isOwner = role === "OWNER";
  // Audit log is owner/admin only (the backend 403s otherwise); Billing is
  // owner-only. Role null (loading) counts as neither, so neither tab flashes.
  const isAdmin = isOwner || role === "ADMIN";
  // Sending approval shows only for a workspace the gate applies to (new
  // since the gate shipped, not grandfathered).
  const approval = useSendingApproval();
  const showSending = approvalApplies(approval.data);
  // Contact fields shows once the backend answers with the feature. A 404
  // (older backend) keeps the tab hidden with no error; any other failed read
  // still shows it, so the panel can offer a retry.
  const contactFields = useContactFields();
  const showFields = contactFields.supported || contactFields.query.isError;
  const visibleTabs = useMemo(
    () =>
      tabs.filter(
        (t) =>
          (t.id !== "billing" || isOwner) &&
          (t.id !== "audit" || isAdmin) &&
          (t.id !== "sending" || showSending) &&
          (t.id !== "fields" || showFields)
      ),
    [isOwner, isAdmin, showSending, showFields]
  );

  const tabIds = useMemo(
    () => new Set(visibleTabs.map((t) => t.id)),
    [visibleTabs]
  );
  const [activeTab, setActiveTab] = useState("profile");

  useEffect(() => {
    if (typeof tabFromUrl !== "string") return;
    if (!tabIds.has(tabFromUrl)) return;
    setActiveTab(tabFromUrl);
  }, [tabFromUrl, tabIds]);

  // Deep-linked /settings?tab=billing|audit without the role: bounce to profile.
  useEffect(() => {
    if (activeTab === "billing" && !isOwner) setActiveTab("profile");
    if (activeTab === "audit" && !isAdmin) setActiveTab("profile");
  }, [activeTab, isOwner, isAdmin]);

  const selectTab = (id: string) => {
    setActiveTab(id);
    const next = new URLSearchParams(searchParamsString);
    next.set("tab", id);
    router.replace(`/settings?${next.toString()}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 lg:flex-row lg:gap-12">
      <aside className="lg:w-56 lg:shrink-0">
        <h1 className="mb-6 text-3xl font-semibold tracking-tight text-foreground">
          Settings
        </h1>
        <SettingsNav
          items={visibleTabs}
          value={activeTab}
          onValueChange={selectTab}
          className="lg:sticky lg:top-6"
        />
      </aside>

      <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="space-y-6"
          >
            {activeTab === "profile" && <ProfileSettings />}
            {activeTab === "account" && <CompanySettingsView />}
            {activeTab === "privacy" && <PrivacyIdentitySettings />}
            {activeTab === "team" && <TeamAccessSettings />}
            {activeTab === "sending" && <SendingApprovalSection />}
            {activeTab === "exports" && <ExportRequestsPanel />}
            {activeTab === "fields" && showFields && <ContactFieldsManager />}
            {activeTab === "audit" && isAdmin && <AuditLog />}
            {activeTab === "billing" && isOwner && <BillingSettings />}
            {activeTab === "rewards" && <RewardsSettings />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
