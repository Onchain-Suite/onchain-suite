"use client";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { useScroll, useTransform } from "motion/react";
import { useRouter } from "next/navigation";
import React from "react";

import { Button } from "@/ui/button";
import { GoogleGeminiEffect } from "@/ui/google-gemini-effect";

import { hugeicon } from "@/shared/components/common/hugeicon";
import { AUTH_ROUTES } from "@/shared/config/app-routes";

const ArrowRightIcon = hugeicon(ArrowRight01Icon, "ArrowRightIcon");

export function CTASection() {
  const ref = React.useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const { push } = useRouter();
  const calendlyUrl = "https://calendly.com/onchainsuite/30min";
  const authEntryEnabledRaw = process.env.NEXT_PUBLIC_AUTH_ENTRY_ENABLED;
  const authEntryEnabled =
    typeof authEntryEnabledRaw === "string"
      ? ["true", "1", "yes", "on"].includes(authEntryEnabledRaw.toLowerCase())
      : true;

  const pathLengthFirst = useTransform(scrollYProgress, [0, 0.8], [0.2, 1.2]);
  const pathLengthSecond = useTransform(scrollYProgress, [0, 0.8], [0.15, 1.2]);
  const pathLengthThird = useTransform(scrollYProgress, [0, 0.8], [0.1, 1.2]);
  const pathLengthFourth = useTransform(scrollYProgress, [0, 0.8], [0.05, 1.2]);
  const pathLengthFifth = useTransform(scrollYProgress, [0, 0.8], [0, 1.2]);

  return (
    <div
      className="h-[400vh] bg-background w-full rounded-md relative pt-40 overflow-clip"
      ref={ref}
    >
      <GoogleGeminiEffect
        title="Transform Your Web3 Marketing"
        description="Synthesize on-chain and off-chain data for personalized engagement at scale"
        pathLengths={[
          pathLengthFirst,
          pathLengthSecond,
          pathLengthThird,
          pathLengthFourth,
          pathLengthFifth,
        ]}
      >
        <div className="md:mt-12 mt-8 flex items-center justify-center z-30 gap-3">
          {authEntryEnabled ? (
            <Button
              className="group min-w-[160px] md:text-base text-xs md:px-4 md:py-2 px-2 py-1"
              onClick={() => push(AUTH_ROUTES.REGISTER)}
            >
              Get Started
              <ArrowRightIcon
                aria-hidden="true"
                className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1"
              />
            </Button>
          ) : null}
          <Button
            variant="outline"
            className="min-w-[160px] md:text-base text-xs md:px-4 md:py-2 px-2 py-1"
            asChild
          >
            <a href={calendlyUrl} target="_blank" rel="noreferrer">
              Book a Demo
            </a>
          </Button>
        </div>
      </GoogleGeminiEffect>
    </div>
  );
}
