import type { ComponentType, SVGProps } from "react";

import {
  CodeBracketIcon,
  PencilSquareIcon,
  Square3Stack3DIcon,
} from "./email-icons";
import type { EmailSource } from "@/automation/types/email-step";

/** The glyph for each way of making an email. */
export const EMAIL_CHOICE_ICONS: Record<
  EmailSource,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  write: PencilSquareIcon,
  saved: Square3Stack3DIcon,
  html: CodeBracketIcon,
};
