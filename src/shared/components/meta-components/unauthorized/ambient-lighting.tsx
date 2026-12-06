"use client";

import { motion } from "framer-motion";
import { memo } from "react";

import { FloatingParticle } from "@/components/common/floating-particle";

export const AmbientLighting = memo(function AmbientLighting() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <FloatingParticle particleNo={20} />
      </div>
      <motion.div
        className="pointer-events-none absolute top-1/4 left-1/4 h-96 w-96 rounded-full blur-3xl"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--color-warning) 10%, transparent)",
        }}
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.1, 0.3, 0.1],
        }}
        transition={{
          duration: 8,
          repeat: Number.POSITIVE_INFINITY,
          ease: "easeInOut",
        }}
      />
      <motion.div
        className="pointer-events-none absolute right-1/4 bottom-1/4 h-80 w-80 rounded-full blur-3xl"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--color-primary) 8%, transparent)",
        }}
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.08, 0.2, 0.08],
        }}
        transition={{
          duration: 10,
          repeat: Number.POSITIVE_INFINITY,
          ease: "easeInOut",
          delay: 3,
        }}
      />
    </>
  );
});
