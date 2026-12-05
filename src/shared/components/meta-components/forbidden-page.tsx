"use client";

import {
  AlertCircleIcon,
  Home01Icon,
  Key01Icon,
  LockPasswordIcon,
  Mail01Icon,
  ShieldCheckIcon as ShieldCheckGlyph,
} from "@hugeicons/core-free-icons";
import { motion, useAnimation } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

import { FloatingParticle } from "@/components/common/floating-particle";
import { FloatingSymbol } from "@/components/common/floating-symbol";
import { hugeicon } from "@/components/common/hugeicon";
import { Button } from "@/components/ui/button";

import { AUTH_ROUTES } from "@/config/app-routes";

const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const ExclamationCircleIcon = hugeicon(
  AlertCircleIcon,
  "ExclamationCircleIcon"
);
const HomeIcon = hugeicon(Home01Icon, "HomeIcon");
const KeyIcon = hugeicon(Key01Icon, "KeyIcon");
const LockClosedIcon = hugeicon(LockPasswordIcon, "LockClosedIcon");
const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");

export default function ForbiddenPage() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const controls = useAnimation();

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    controls.start({
      rotate: [0, 3, -3, 0],
      scale: [1, 1.05, 1],
      transition: {
        duration: 5,
        repeat: Number.POSITIVE_INFINITY,
        ease: "easeInOut",
      },
    });
  }, [controls]);

  return (
    <div className="from-background via-background relative flex min-h-screen items-center justify-center overflow-hidden bg-linear-to-br to-warning/5">
      {/* Animated Background */}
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

        {/* Interactive cursor effect */}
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

        {/* Floating lock symbols */}
        <FloatingSymbol elementNo={8}>
          <LockClosedIcon
            className="h-5 w-5 text-warning/30"
            aria-hidden="true"
          />
        </FloatingSymbol>
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          {/* Animated Shield Icon */}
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

                {/* Lock overlay */}
                <motion.div
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transform"
                  animate={{
                    scale: [1, 1.1, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                  }}
                >
                  <LockClosedIcon
                    className="h-8 w-8 text-warning"
                    aria-hidden="true"
                  />
                </motion.div>
              </div>

              {/* Pulsing glow */}
              <motion.div
                className="absolute inset-0 rounded-3xl bg-warning/20 blur-xl"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.3, 0.6, 0.3],
                }}
                transition={{
                  duration: 2,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeInOut",
                }}
              />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mb-4 text-6xl font-black sm:text-7xl md:text-8xl"
            >
              <span className="bg-linear-to-r from-warning via-warning to-warning bg-clip-text text-transparent">
                403
              </span>
            </motion.h1>
          </motion.div>

          {/* Forbidden Message */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mb-8"
          >
            <h2 className="mb-4 text-2xl font-bold sm:text-3xl md:text-4xl">
              Access{" "}
              <span className="bg-linear-to-r from-warning to-warning bg-clip-text text-transparent">
                Denied
              </span>
            </h2>
            <p className="text-muted-foreground mx-auto mb-6 max-w-2xl text-lg leading-relaxed">
              You don&apos;t have permission to access this resource. This area
              is restricted to authorized users only.
            </p>

            {/* Permission Info */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="inline-flex items-center gap-3 rounded-xl border border-warning/20 bg-warning/10 px-6 py-3 text-warning"
            >
              <ExclamationCircleIcon className="h-5 w-5" aria-hidden="true" />
              <span className="font-medium">Authentication Required</span>
            </motion.div>
          </motion.div>

          {/* Security Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="mx-auto mb-12 grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-3"
          >
            {[
              {
                icon: ShieldCheckIcon,
                title: "Secure Access",
                description: "Protected by enterprise-grade security",
                color: "text-data-1",
                bg: "bg-data-1/10 border-data-1/20",
              },
              {
                icon: KeyIcon,
                title: "Authentication",
                description: "Valid credentials required",
                color: "text-data-2",
                bg: "bg-data-2/10 border-data-2/20",
              },
              {
                icon: LockClosedIcon,
                title: "Encryption",
                description: "Data protected with AES-256",
                color: "text-data-3",
                bg: "bg-data-3/10 border-data-3/20",
              },
            ].map((feature, index) => {
              const FeatureIcon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 1 + index * 0.1 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className={`rounded-xl border p-6 ${feature.bg} transition-all duration-300`}
                >
                  <FeatureIcon
                    className={`h-8 w-8 ${feature.color} mx-auto mb-3`}
                    aria-hidden="true"
                  />
                  <h3 className="mb-2 font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.2 }}
            className="mb-12 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <Button
              asChild
              size="lg"
              className="group px-8 py-6 text-lg font-semibold"
            >
              <Link href={AUTH_ROUTES.LOGIN}>
                <KeyIcon
                  className="mr-2 h-5 w-5 transition-transform group-hover:rotate-12"
                  aria-hidden="true"
                />
                Sign In
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="group px-8 py-6 text-lg font-semibold"
            >
              <Link href="/">
                <HomeIcon
                  className="mr-2 h-5 w-5 transition-transform group-hover:scale-110"
                  aria-hidden="true"
                />
                Back to Home
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="group px-8 py-6 text-lg font-semibold"
            >
              <EnvelopeIcon
                className="mr-2 h-5 w-5 transition-transform group-hover:scale-110"
                aria-hidden="true"
              />
              Request Access
            </Button>
          </motion.div>

          {/* Help Information */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.4 }}
            className="mx-auto max-w-2xl"
          >
            <div className="bg-card border-border rounded-xl border p-6">
              <h3 className="mb-3 font-semibold">Need Help?</h3>
              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground mb-2">
                    If you believe you should have access:
                  </p>
                  <ul className="text-muted-foreground space-y-1">
                    <li>• Check your login credentials</li>
                    <li>• Contact your administrator</li>
                    <li>• Request permission upgrade</li>
                  </ul>
                </div>
                <div>
                  <p className="text-muted-foreground mb-2">
                    For immediate assistance:
                  </p>
                  <ul className="text-muted-foreground space-y-1">
                    <li>
                      • Email:{" "}
                      <a
                        href="mailto:support@onchain-suite.com"
                        className="text-link hover:underline"
                      >
                        support@onchain-suite.com
                      </a>
                    </li>
                    <li>• Phone: +1 (555) 123-4567</li>
                    <li>• Live Chat: Available 24/7</li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Floating particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <FloatingParticle particleNo={12} />
      </div>
    </div>
  );
}
