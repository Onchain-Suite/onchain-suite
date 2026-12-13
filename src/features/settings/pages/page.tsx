"use client";

import { AnimatePresence, motion } from "motion/react";

import AuditLog from "../components/audit/audit-log";
import BillingSettings from "../components/billing/billing";
import PrivacyIdentitySettings from "../components/privacy/privacy";
import ProfileSettings from "../components/profile/profile";
import RewardsSettings from "../components/rewards/rewards";
import { SendingApprovalSection } from "../components/sending-approval/sending-approval-section";
import { SettingsNav } from "../components/settings-nav";
import TeamAccessSettings from "../components/team/team";
import { useSettingsTab } from "../hooks/use-settings-tab";
import { useVisibleSettingsTabs } from "../hooks/use-visible-settings-tabs";
import CompanySettingsView from "./company-settings-view";
import { ContactFieldsManager, ExportRequestsPanel } from "@/audience/client";

export default function SettingsPage() {
  const { visibleTabs, visibleIds, isOwner, isAdmin, showFields } =
    useVisibleSettingsTabs();
  const { activeTab, selectTab } = useSettingsTab(visibleIds);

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
