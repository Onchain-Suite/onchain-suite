"use client";

import {
  ChartIncreaseIcon,
  ChartLineData01Icon,
  Flag01Icon,
  FlashIcon,
  ShieldCheckIcon as ShieldCheckGlyph,
  UserGroupIcon as UserGroupGlyph,
} from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";

import { AnimatedTabs } from "@/ui/animated-tabs";

import { ProductTabContent } from "./product-tab-content";
import { hugeicon } from "@/shared/components/common/hugeicon";

const ArrowTrendingUpIcon = hugeicon(ChartIncreaseIcon, "ArrowTrendingUpIcon");
const BoltIcon = hugeicon(FlashIcon, "BoltIcon");
const ChartBarIcon = hugeicon(ChartLineData01Icon, "ChartBarIcon");
const FlagIcon = hugeicon(Flag01Icon, "FlagIcon");
const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");

export function ProductsSection() {
  const [_, setActiveIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    if (isHovering) return; // Don't auto-switch when hovering

    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % 3); // Cycle through 3 products
    }, 3000); // Changed from 5000 to 3000ms

    return () => clearInterval(interval);
  }, [isHovering]); // Added isHovering as dependency

  const tabs = [
    {
      title: "R3tain",
      value: "r3tain",
      content: (
        <ProductTabContent
          icon="https://res.cloudinary.com/dwnkqkx8q/image/upload/v1761714418/R_Icon_Gradient_Blue_jasvew.png"
          title="R3tain"
          description="Email marketing tool designed specifically to enhance user retention through personalized, behavior-triggered communication deeply integrated with blockchain analytics."
          features={[
            {
              icon: <FlagIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Advanced Personalization",
              description:
                "Email segmentation based on user activities off and on chain, wallet transactions, and behavioral patterns",
            },
            {
              icon: <BoltIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Behavioral Automation",
              description:
                "Real-time triggered emails based on precise on-chain events like liquidity changes and NFT transactions",
            },
            {
              icon: <ChartBarIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Integrated Analytics",
              description:
                "Real-time performance analytics directly integrated, providing instant feedback on campaign effectiveness",
            },
            {
              icon: (
                <ArrowTrendingUpIcon aria-hidden="true" className="h-5 w-5" />
              ),
              title: "Retention Focus",
              description:
                "Purpose-built for Web3 brands to maximize user engagement and reduce churn through targeted campaigns",
            },
          ]}
          productSlug="r3tain"
        />
      ),
    },
    {
      title: "Onch3n",
      value: "onch3n",
      content: (
        <ProductTabContent
          icon="https://res.cloudinary.com/dwnkqkx8q/image/upload/v1761714420/O_Icon_Gradient_Blue_wqzgcg.png"
          title="Onch3n"
          description="Retention-focused behavioral analytics tool that captures, processes, and interprets blockchain-based user behavior to boost retention through actionable insights."
          features={[
            {
              icon: (
                <ArrowTrendingUpIcon aria-hidden="true" className="h-5 w-5" />
              ),
              title: "AI-Driven Insights",
              description:
                "Predicts churn risks and identifies high-value users with real-time metrics like engagement scores",
            },
            {
              icon: <ChartBarIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Customizable Dashboards",
              description:
                "Simplifies on-chain data into marketer-friendly visuals highlighting retention signals",
            },
            {
              icon: <BoltIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Seamless R3tain Integration",
              description:
                "Directly feeds insights into R3tain for automated, personalized email campaigns",
            },
            {
              icon: <FlagIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Cross-Chain Support",
              description:
                "Analyzes activity across major blockchains including Ethereum, Solana, and Base",
            },
          ]}
          productSlug="onch3n"
        />
      ),
    },
    {
      title: "3ridge",
      value: "3ridge",
      content: (
        <ProductTabContent
          icon="https://res.cloudinary.com/dwnkqkx8q/image/upload/v1761714419/B_Icon_Gradient_Blue_v6ttgj.png"
          title="3ridge"
          description="Core authentication and data management platform enabling Web3 platforms to seamlessly integrate marketing and analytics with privacy-preserving user onboarding."
          features={[
            {
              icon: <BoltIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Seamless Integration",
              description:
                "Simplifies embedding OnchainSuite tools for developers with SDK and API suite",
            },
            {
              icon: <ShieldCheckIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Flexible Authentication",
              description:
                "Enables login via email or wallet with zero-knowledge hashing for privacy",
            },
            {
              icon: <UserGroupIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Profile Enrichment",
              description:
                "Unifies user data including email, wallet, socials, and IP for analytics",
            },
            {
              icon: <FlagIcon aria-hidden="true" className="h-5 w-5" />,
              title: "Multi-Chain Support",
              description:
                "Supports EVM chains like Ethereum and Polygon, plus non-EVM like Solana",
            },
          ]}
          productSlug="3ridge"
        />
      ),
    },
  ];

  return (
    <section className="relative py-20 px-4 md:py-32">
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="mb-12 text-center">
          <p className="mb-4 text-sm font-medium uppercase tracking-wider text-muted-foreground">
            Products
          </p>
          <h2 className="text-balance text-3xl font-bold text-foreground md:text-5xl lg:text-6xl">
            Integrated Communication Layer
            <br />
            <span className="text-muted-foreground">
              Built Natively for Web3
            </span>
          </h2>
        </div>

        <div
          className="relative perspective-[1000px]"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          <AnimatedTabs
            tabs={tabs}
            containerClassName="mb-8 justify-center"
            activeTabClassName="bg-primary/10"
            tabClassName="text-sm md:text-base font-medium transition-colors hover:text-foreground"
            contentClassName="mt-12"
          />
        </div>
      </div>
    </section>
  );
}
