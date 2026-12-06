"use client";

import { motion } from "framer-motion";
import { memo } from "react";

import { Button } from "@/components/ui/button";

import { ArrowRightIcon, KeyIcon, UserIcon } from "./unauthorized-icons";

export const PrimaryActions = memo(function PrimaryActions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 1.2 }}
      className="mb-12 flex flex-col items-center justify-center gap-4 sm:flex-row"
    >
      <Button size="lg" className="group px-8 py-6 text-lg font-semibold">
        <KeyIcon
          className="mr-2 h-5 w-5 transition-transform group-hover:rotate-12"
          aria-hidden="true"
        />
        Sign In
        <ArrowRightIcon
          className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </Button>
      <Button
        variant="outline"
        size="lg"
        className="group px-8 py-6 text-lg font-semibold"
      >
        <UserIcon
          className="mr-2 h-5 w-5 transition-transform group-hover:scale-110"
          aria-hidden="true"
        />
        Create Account
      </Button>
    </motion.div>
  );
});
