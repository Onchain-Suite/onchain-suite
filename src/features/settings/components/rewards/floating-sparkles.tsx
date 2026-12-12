"use client";

import { SparklesIcon as SparklesGlyph } from "@hugeicons/core-free-icons";
import { motion } from "motion/react";
import { memo } from "react";

import { hugeicon } from "@/components/common";

import { useSparkles } from "@/settings/hooks/use-sparkles";

const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");

const FloatingSparkles = memo(function FloatingSparkles() {
  const sparkles = useSparkles();

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {sparkles.map(({ id, x, y, duration, delay }) => (
        <motion.div
          key={id}
          className="absolute"
          initial={{ opacity: 0, x, y, scale: 0 }}
          animate={{
            opacity: [0, 1, 0],
            y: [0, -100],
            scale: [0, 1, 0],
          }}
          transition={{
            duration,
            repeat: Number.POSITIVE_INFINITY,
            delay,
            ease: "easeInOut",
          }}
          style={{
            left: "50%",
            top: "50%",
          }}
        >
          <SparklesIcon
            className="h-4 w-4 text-primary"
            style={{ opacity: 0.5 }}
            aria-hidden="true"
          />
        </motion.div>
      ))}
    </div>
  );
});

export default FloatingSparkles;
