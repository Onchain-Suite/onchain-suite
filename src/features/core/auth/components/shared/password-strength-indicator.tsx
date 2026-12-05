"use client";

import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { motion } from "framer-motion";
import { useMemo } from "react";
import { v4 as uuidV4 } from "uuid";

import { hugeicon } from "@/shared/components/common/hugeicon";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");

interface PasswordStrengthIndicatorProps {
  password: string;
  className?: string;
}

export function PasswordStrengthIndicator({
  password,
  className = "",
}: PasswordStrengthIndicatorProps) {
  const { strength, requirements } = useMemo(() => {
    const reqs = [
      { text: "At least 8 characters", met: password.length >= 8 },
      { text: "One uppercase letter", met: /[A-Z]/.test(password) },
      { text: "One lowercase letter", met: /[a-z]/.test(password) },
      { text: "One number", met: /[0-9]/.test(password) },
      { text: "One special character", met: /[^A-Za-z0-9]/.test(password) },
    ];

    const strength = reqs.filter((req) => req.met).length;

    return { strength, requirements: reqs };
  }, [password]);

  const getStrengthColor = () => {
    if (strength <= 2) return "bg-error";
    if (strength <= 3) return "bg-warning";
    return "bg-success";
  };

  const getStrengthText = () => {
    if (strength <= 2) return "Weak";
    if (strength <= 3) return "Medium";
    return "Strong";
  };

  if (!password) return null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      className={`space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Password strength:</span>
        <span
          className={`font-medium ${
            strength <= 2
              ? "text-error"
              : strength <= 3
                ? "text-warning"
                : "text-success"
          }`}
        >
          {getStrengthText()}
        </span>
      </div>
      <div className="bg-muted h-2 w-full rounded-full">
        <motion.div
          className={`h-2 rounded-full ${getStrengthColor()}`}
          initial={{ width: 0 }}
          animate={{ width: `${(strength / 5) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <div className="space-y-2">
        <p className="text-muted-foreground text-sm font-medium">
          Password requirements:
        </p>
        <div className="grid grid-cols-1 gap-1">
          {requirements.map((req, index) => (
            <motion.div
              key={uuidV4()}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`flex items-center text-xs ${
                req.met ? "text-link" : "text-muted-foreground"
              }`}
            >
              <CheckCircleIcon
                aria-hidden="true"
                className={`mr-2 h-3 w-3 ${
                  req.met ? "text-primary" : "text-muted-foreground/50"
                }`}
              />
              {req.text}
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
