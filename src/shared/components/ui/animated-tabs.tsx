"use client";

import { motion } from "motion/react";
import type React from "react";
import { useState } from "react";

import { cn } from "@/lib/utils";

interface AnimatedTab {
  title: string;
  value: string;
  content?: string | React.ReactNode;
}

export interface AnimatedTabsProps {
  tabs: AnimatedTab[];
  containerClassName?: string;
  activeTabClassName?: string;
  tabClassName?: string;
  contentClassName?: string;
}

export const AnimatedTabs = ({
  tabs: propTabs,
  containerClassName,
  activeTabClassName,
  tabClassName,
  contentClassName,
}: AnimatedTabsProps) => {
  const [active, setActive] = useState<AnimatedTab>(propTabs[0]);
  const [tabs, setTabs] = useState<AnimatedTab[]>(propTabs);

  const moveSelectedTabToTop = (idx: number) => {
    const newTabs = [...propTabs];
    const selectedTab = newTabs.splice(idx, 1);
    newTabs.unshift(selectedTab[0]);
    setTabs(newTabs);
    setActive(newTabs[0]);
  };

  const [hovering, setHovering] = useState(false);

  return (
    <>
      <div
        className={cn(
          "flex flex-row items-center justify-start perspective-[1000px] relative overflow-auto sm:overflow-visible no-visible-scrollbar max-w-full w-full",
          containerClassName
        )}
      >
        {propTabs.map((tab, idx) => (
          <button
            key={tab.title}
            onClick={() => {
              moveSelectedTabToTop(idx);
            }}
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
            className={cn("relative px-4 py-2 rounded-full", tabClassName)}
            style={{
              transformStyle: "preserve-3d",
            }}
          >
            {active.value === tab.value && (
              <motion.div
                layoutId="clickedbutton"
                transition={{ type: "spring", bounce: 0.3, duration: 0.6 }}
                className={cn(
                  "absolute inset-0 bg-muted rounded-full",
                  activeTabClassName
                )}
              />
            )}

            <span className="relative block text-foreground">{tab.title}</span>
          </button>
        ))}
      </div>
      <FadeInDiv
        tabs={tabs}
        active={active}
        key={active.value}
        hovering={hovering}
        className={cn("mt-32", contentClassName)}
      />
    </>
  );
};

export interface FadeInDivProps {
  className?: string;
  key?: string;
  tabs: AnimatedTab[];
  active: AnimatedTab;
  hovering?: boolean;
}

export const FadeInDiv = ({ className, tabs, hovering }: FadeInDivProps) => {
  const isActive = (tab: AnimatedTab) => {
    return tab.value === tabs[0].value;
  };
  return (
    <div className="relative w-full min-h-[700px] md:min-h-[650px] lg:min-h-[600px]">
      {tabs.map((tab, idx) => (
        <motion.div
          key={tab.value}
          layoutId={tab.value}
          style={{
            scale: 1 - idx * 0.1,
            top: hovering ? (tab.value === tabs[0].value ? 0 : idx * -50) : 0,
            zIndex: 50 - idx,
            opacity: idx < 3 ? 1 - idx * 0.1 : 0,
          }}
          animate={{
            y: isActive(tab) ? [0, 40, 0] : 0,
          }}
          className={cn(
            "w-full",
            isActive(tab) ? "relative" : "absolute inset-0",
            className
          )}
        >
          {tab.content}
        </motion.div>
      ))}
    </div>
  );
};
