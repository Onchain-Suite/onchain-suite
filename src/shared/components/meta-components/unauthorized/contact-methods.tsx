"use client";

import { motion } from "framer-motion";
import { memo } from "react";

import { CONTACT_METHODS } from "./unauthorized-content";

export const ContactMethods = memo(function ContactMethods() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 1.4 }}
      className="mb-12"
    >
      <h3 className="mb-6 text-lg font-semibold">Need Help Getting Access?</h3>
      <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
        {CONTACT_METHODS.map((method, index) => {
          const MethodIcon = method.icon;
          return (
            <motion.div
              key={method.title}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 1.6 + index * 0.1 }}
              whileHover={{ scale: 1.05, y: -3 }}
              className={`rounded-xl border p-4 ${method.bg} group cursor-pointer transition-all duration-300`}
            >
              <MethodIcon
                className={`h-6 w-6 ${method.color} mx-auto mb-3 transition-transform group-hover:scale-110`}
                aria-hidden="true"
              />
              <h4 className="mb-1 font-medium">{method.title}</h4>
              <p className="text-muted-foreground mb-2 text-xs">
                {method.description}
              </p>
              <p className={`text-sm font-medium ${method.color}`}>
                {method.action}
              </p>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
});
