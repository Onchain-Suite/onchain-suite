import Image from "next/image";

import { PARTNERS } from "@/website/constants/landing-partners";

/** The partner logo row (contained, rounded so any logo background reads as a tile). */
export function PartnerLogos() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5 sm:gap-x-12">
      {PARTNERS.map((p) => (
        <div
          key={p.name}
          className="relative h-11 w-11 overflow-hidden rounded-xl border sm:h-12 sm:w-12"
          style={{ borderColor: "var(--line)" }}
          title={p.name}
        >
          <Image
            src={p.src}
            alt={p.name}
            fill
            sizes="48px"
            className="object-cover"
          />
        </div>
      ))}
    </div>
  );
}
