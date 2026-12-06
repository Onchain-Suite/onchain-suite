"use client";

import { motion } from "framer-motion";
import { memo, useState } from "react";

import { AUTH_STEPS } from "./unauthorized-content";

export const AuthSteps = memo(function AuthSteps() {
  const [currentStep, setCurrentStep] = useState(0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.8 }}
      className="mb-12"
    >
      <h3 className="mb-8 text-xl font-semibold">How to Get Access</h3>
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-3">
        {AUTH_STEPS.map((step, index) => {
          const StepIcon = step.icon;
          return (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1 + index * 0.1 }}
              whileHover={{ scale: 1.05, y: -5 }}
              className={`relative cursor-pointer rounded-xl border p-6 transition-all duration-300 ${
                currentStep === index
                  ? "border-warning/30 bg-warning/10 shadow-lg"
                  : "bg-card border-border hover:border-warning/20"
              } `}
              onClick={() => setCurrentStep(index)}
            >
              {/* Step number */}
              <div className="absolute -top-3 -left-3 flex h-8 w-8 items-center justify-center rounded-full bg-warning text-sm font-bold text-on-status">
                {index + 1}
              </div>

              <StepIcon
                className="mx-auto mb-4 h-8 w-8 text-warning"
                aria-hidden="true"
              />
              <h4 className="mb-2 font-semibold">{step.title}</h4>
              <p className="text-muted-foreground text-sm">
                {step.description}
              </p>

              {/* Progress indicator */}
              <motion.div
                className="absolute bottom-0 left-0 h-1 rounded-b-xl bg-warning"
                initial={{ width: 0 }}
                animate={{ width: currentStep >= index ? "100%" : "0%" }}
                transition={{ duration: 0.5 }}
              />
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
});
