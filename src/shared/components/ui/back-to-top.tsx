"use client";
import { ArrowUp01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";

import { hugeicon } from "@/components/common/hugeicon";
import { Button } from "@/components/ui/button";

const ChevronUpIcon = hugeicon(ArrowUp01Icon, "ChevronUpIcon");

export const BackToTop = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.pageYOffset > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility);
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <>
      {isVisible && (
        <Button
          size="icon"
          className="animate-fade-in fixed right-8 bottom-8 z-50 rounded-full shadow-lg transition-transform hover:scale-110"
          onClick={scrollToTop}
        >
          <ChevronUpIcon className="h-5 w-5" aria-hidden="true" />
        </Button>
      )}
    </>
  );
};
