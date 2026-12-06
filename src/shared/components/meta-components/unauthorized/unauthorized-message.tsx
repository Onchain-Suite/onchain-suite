"use client";

import { motion } from "framer-motion";
import { memo } from "react";

import { ShieldCheckIcon } from "./unauthorized-icons";

export const UnauthorizedMessage = memo(function UnauthorizedMessage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.4 }}
      className="mb-12"
    >
      <h2 className="mb-4 text-2xl font-bold sm:text-3xl md:text-4xl">
        Authentication{" "}
        <span className="bg-linear-to-r from-warning to-warning bg-clip-text text-transparent">
          Required
        </span>
      </h2>
      <p className="text-muted-foreground mx-auto mb-8 max-w-2xl text-lg leading-relaxed">
        You need to be authenticated to access this resource. Please sign in
        with your credentials or request access if you don&apos;t have an
        account yet.
      </p>

      {/* Security Badge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.6 }}
        className="mb-8 inline-flex items-center gap-3 rounded-xl border border-warning/20 bg-warning/10 px-6 py-3 text-warning"
      >
        <ShieldCheckIcon className="h-5 w-5" aria-hidden="true" />
        <span className="font-medium">Secure Access Portal</span>
      </motion.div>
    </motion.div>
  );
});
