import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";

import { DevelopersMenu } from "@/website/components/landing/v2/shared/developers-menu";
import {
  ArrowRightIcon,
  ArrowTopRightOnSquareIcon,
} from "@/website/components/landing/v2/shared/icons";
import { PlatformMenu } from "@/website/components/landing/v2/shared/platform-menu";
import { DOCS_URL } from "@/website/constants/landing-links";
import {
  MENU_WIDTH,
  type MenuId,
  menuSlide,
} from "@/website/constants/landing-nav-menu";

interface NavMegaMenuProps {
  openMenu: MenuId;
  slideDir: number;
}

export function NavMegaMenu({ openMenu, slideDir }: NavMegaMenuProps) {
  return (
    <motion.div
      key="mega-menu"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
      className="absolute inset-x-0 top-full hidden justify-center px-4 md:flex"
    >
      {/* pt bridges the gap so hover stays continuous */}
      <motion.div
        className="w-full pt-2"
        animate={{ maxWidth: MENU_WIDTH[openMenu] }}
        initial={false}
        style={{ maxWidth: MENU_WIDTH[openMenu] }}
        transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <motion.div
          layout
          className="overflow-hidden rounded-2xl border p-4 shadow-[0_30px_80px_-30px_rgba(26,24,20,0.3)]"
          style={{
            borderColor: "var(--line)",
            background: "color-mix(in oklab, var(--surface) 96%, transparent)",
            backdropFilter: "blur(8px)",
          }}
          transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
        >
          {/* Only the menu body slides/cross-fades; the footer is shared. */}
          <div className="relative">
            <AnimatePresence mode="popLayout" initial={false} custom={slideDir}>
              <motion.div
                key={openMenu}
                custom={slideDir}
                variants={menuSlide}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.26, ease: [0.2, 0.7, 0.2, 1] }}
              >
                {openMenu === "platform" ? (
                  <PlatformMenu />
                ) : (
                  <DevelopersMenu />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <div
            className="mt-5 flex items-center gap-5 border-t pt-4"
            style={{ borderColor: "var(--line)" }}
          >
            <Link
              href="/#monitor"
              className="inline-flex items-center gap-1 text-[13px] font-semibold t-acc"
            >
              See how it works
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[13px] font-semibold t-muted transition-colors hover:t-ink"
            >
              Read the docs
              <ArrowTopRightOnSquareIcon
                className="h-3.5 w-3.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
