"use client";

import { motion, useAnimation } from "framer-motion";
import { memo, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";

import { LockClosedIcon, ShieldCheckIcon } from "./unauthorized-icons";

export const SecurityShield = memo(function SecurityShield() {
  const controls = useAnimation();

  useEffect(() => {
    controls.start({
      rotate: [0, 2, -2, 0],
      scale: [1, 1.02, 1],
      transition: {
        duration: 6,
        repeat: Number.POSITIVE_INFINITY,
        ease: "easeInOut",
      },
    });
  }, [controls]);

  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className="relative mb-8"
    >
      <motion.div
        animate={controls}
        className="relative mx-auto mb-6 h-32 w-32"
      >
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl border-2 border-warning/30 bg-linear-to-r from-warning/20 to-warning/10">
          <ShieldCheckIcon
            className="h-16 w-16 text-warning"
            aria-hidden="true"
          />

          {/* Rotating lock overlay */}
          <motion.div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transform"
            animate={{
              rotate: [0, 360],
            }}
            transition={{
              duration: 20,
              repeat: Number.POSITIVE_INFINITY,
              ease: "linear",
            }}
          >
            <LockClosedIcon
              className="h-6 w-6 text-warning/60"
              aria-hidden="true"
            />
          </motion.div>

          {/* Security scan lines */}
          <motion.div
            className="absolute inset-0 bg-linear-to-b from-transparent via-warning/20 to-transparent"
            animate={{
              y: ["-100%", "100%"],
            }}
            transition={{
              duration: 3,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
          />
        </div>

        {/* Pulsing security perimeter */}
        <motion.div
          className="absolute inset-0 rounded-3xl border-2 border-warning/40"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.4, 0.8, 0.4],
          }}
          transition={{
            duration: 2,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        />

        {/* Orbiting security elements */}
        <motion.div
          className="pointer-events-none absolute inset-0"
          animate={{ rotate: 360 }}
          transition={{
            duration: 15,
            repeat: Number.POSITIVE_INFINITY,
            ease: "linear",
          }}
        >
          {[0, 90, 180, 270].map((angle, i) => (
            <motion.div
              key={uuidv4()}
              className="absolute h-3 w-3 rounded-full bg-warning/60"
              style={{
                left: "50%",
                top: "50%",
                transformOrigin: "0 0",
                transform: `rotate(${angle}deg) translateX(80px) translateY(-6px)`,
              }}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.6, 1, 0.6],
              }}
              transition={{
                duration: 2,
                repeat: Number.POSITIVE_INFINITY,
                delay: i * 0.2,
              }}
            />
          ))}
        </motion.div>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="mb-4 text-6xl font-black sm:text-7xl md:text-8xl"
      >
        <span className="bg-linear-to-r from-warning via-warning to-warning bg-clip-text text-transparent">
          401
        </span>
      </motion.h1>
    </motion.div>
  );
});
