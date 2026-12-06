"use client";

import { motion } from "framer-motion";
import { memo } from "react";
import { v4 as uuidv4 } from "uuid";

import { FloatingSymbol } from "@/components/common/floating-symbol";

import { useMousePosition } from "@/hooks/client/use-mouse-position";

import { KeyIcon, LockClosedIcon, ShieldCheckIcon } from "./unauthorized-icons";

/** Radial glow that trails the cursor. Owns the mousemove subscription. */
function CursorGlow() {
  const mousePosition = useMousePosition();
  return (
    <motion.div
      className="pointer-events-none absolute h-96 w-96 rounded-full"
      style={{
        background:
          "radial-gradient(circle, var(--color-warning) 0%, transparent 70%)",
        opacity: 0.08,
      }}
      animate={{
        x: mousePosition.x - 192,
        y: mousePosition.y - 192,
      }}
      transition={{ type: "spring", damping: 30, stiffness: 200 }}
    />
  );
}

export const UnauthorizedBackground = memo(function UnauthorizedBackground() {
  return (
    <div className="absolute inset-0">
      <motion.div
        className="absolute inset-0 opacity-20"
        style={{
          background: `
              radial-gradient(circle at 20% 80%, var(--color-warning) 0%, transparent 50%),
              radial-gradient(circle at 80% 20%, var(--color-primary) 0%, transparent 50%),
              radial-gradient(circle at 40% 40%, var(--color-warning) 0%, transparent 50%)
            `,
        }}
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{
          duration: 8,
          repeat: Number.POSITIVE_INFINITY,
          ease: "easeInOut",
        }}
      />

      {/* Dynamic grid pattern */}
      <motion.div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: `
              linear-gradient(var(--color-warning) 1px, transparent 1px),
              linear-gradient(90deg, var(--color-warning) 1px, transparent 1px)
            `,
          backgroundSize: "50px 50px",
        }}
        animate={{
          backgroundPosition: ["0px 0px", "50px 50px"],
        }}
        transition={{
          duration: 20,
          repeat: Number.POSITIVE_INFINITY,
          ease: "linear",
        }}
      />
      <CursorGlow />
      {/* Floating security symbols */}
      <FloatingSymbol>
        {Array.from({ length: 12 }).map((_, i) =>
          i % 3 === 0 ? (
            <LockClosedIcon
              key={uuidv4()}
              className="h-4 w-4 text-warning/30"
              aria-hidden="true"
            />
          ) : i % 3 === 1 ? (
            <ShieldCheckIcon
              key={uuidv4()}
              className="h-4 w-4 text-warning/30"
              aria-hidden="true"
            />
          ) : (
            <KeyIcon
              key={uuidv4()}
              className="h-4 w-4 text-warning/30"
              aria-hidden="true"
            />
          )
        )}
      </FloatingSymbol>
    </div>
  );
});
