"use client";

import { motion } from "framer-motion";
import { memo } from "react";

import { SECURITY_FEATURES } from "./unauthorized-content";
import {
  CheckCircleIcon,
  KeyIcon,
  ShieldCheckIcon,
} from "./unauthorized-icons";

export const SecurityInfo = memo(function SecurityInfo() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 1.6 }}
      className="mx-auto max-w-3xl"
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Security Features */}
        <div className="bg-card border-border rounded-xl border p-6">
          <ShieldCheckIcon
            className="text-primary mb-4 h-8 w-8"
            aria-hidden="true"
          />
          <h4 className="mb-3 font-semibold">Enterprise Security</h4>
          <ul className="text-muted-foreground space-y-2 text-sm">
            {SECURITY_FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-2">
                <CheckCircleIcon
                  className="h-4 w-4 text-data-2"
                  aria-hidden="true"
                />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        {/* Access Information */}
        <div className="bg-card border-border rounded-xl border p-6">
          <KeyIcon className="mb-4 h-8 w-8 text-warning" aria-hidden="true" />
          <h4 className="mb-3 font-semibold">Access Levels</h4>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Basic Access</span>
              <span className="rounded-full bg-success/10 px-2 py-1 text-xs text-success">
                Available
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Premium Features</span>
              <span className="rounded-full bg-warning/10 px-2 py-1 text-xs text-warning">
                Requires Auth
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Admin Panel</span>
              <span className="rounded-full bg-error/10 px-2 py-1 text-xs text-error">
                Restricted
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Information */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 1.8 }}
        className="bg-muted/50 mt-8 rounded-lg p-4 text-center"
      >
        <p className="text-muted-foreground text-sm">
          By accessing this system, you agree to our{" "}
          <a href="#terms" className="text-link hover:underline">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="#privacy" className="text-link hover:underline">
            Privacy Policy
          </a>
          . For security questions, contact{" "}
          <a
            href="mailto:security@onchain-suite.com"
            className="text-link hover:underline"
          >
            security@onchain-suite.com
          </a>
        </p>
      </motion.div>
    </motion.div>
  );
});
