import {
  Alert02Icon,
  ArrowLeft01Icon,
  Cancel01Icon,
  ComputerIcon,
  Copy01Icon,
  CursorPointer01Icon,
  Delete02Icon,
  Download04Icon,
  Heading01Icon,
  Heading02Icon,
  Heading03Icon,
  Image01Icon,
  LayoutTable01Icon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  Link01Icon,
  LockPasswordIcon,
  Menu01Icon,
  Message02Icon,
  MinusSignIcon,
  Moon02Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  Redo02Icon,
  Share01Icon,
  ShieldCheckIcon as ShieldCheckGlyph,
  SmartPhone01Icon,
  SourceCodeIcon,
  SourceCodeSquareIcon,
  SparklesIcon as SparklesGlyph,
  Tag01Icon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
  Tick02Icon,
  Undo02Icon,
  UnfoldMoreIcon,
  Upload04Icon,
  UserGroupIcon as UserGroupGlyph,
  VariableIcon as VariableGlyph,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import type { ComponentType, SVGProps } from "react";

import { hugeicon } from "@/components/common";

const ArrowDownTrayIcon = hugeicon(Download04Icon, "ArrowDownTrayIcon");
const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
const ArrowsUpDownIcon = hugeicon(UnfoldMoreIcon, "ArrowsUpDownIcon");
const ArrowUpTrayIcon = hugeicon(Upload04Icon, "ArrowUpTrayIcon");
const ArrowUturnLeftIcon = hugeicon(Undo02Icon, "ArrowUturnLeftIcon");
const ArrowUturnRightIcon = hugeicon(Redo02Icon, "ArrowUturnRightIcon");
const Bars3BottomLeftIcon = hugeicon(Menu01Icon, "Bars3BottomLeftIcon");
const Bars3Icon = hugeicon(Menu01Icon, "Bars3Icon");
const BoldIcon = hugeicon(TextBoldIcon, "BoldIcon");
const ChatBubbleBottomCenterTextIcon = hugeicon(
  Message02Icon,
  "ChatBubbleBottomCenterTextIcon"
);
const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ClipboardDocumentIcon = hugeicon(Copy01Icon, "ClipboardDocumentIcon");
const CodeBracketIcon = hugeicon(SourceCodeIcon, "CodeBracketIcon");
const CodeBracketSquareIcon = hugeicon(
  SourceCodeSquareIcon,
  "CodeBracketSquareIcon"
);
const ComputerDesktopIcon = hugeicon(ComputerIcon, "ComputerDesktopIcon");
const CursorArrowRaysIcon = hugeicon(
  CursorPointer01Icon,
  "CursorArrowRaysIcon"
);
const DevicePhoneMobileIcon = hugeicon(
  SmartPhone01Icon,
  "DevicePhoneMobileIcon"
);
const EllipsisHorizontalIcon = hugeicon(
  MoreHorizontalIcon,
  "EllipsisHorizontalIcon"
);
const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);
const EyeIcon = hugeicon(ViewIcon, "EyeIcon");
const H1Icon = hugeicon(Heading01Icon, "H1Icon");
const H2Icon = hugeicon(Heading02Icon, "H2Icon");
const H3Icon = hugeicon(Heading03Icon, "H3Icon");
const ItalicIcon = hugeicon(TextItalicIcon, "ItalicIcon");
const LinkIcon = hugeicon(Link01Icon, "LinkIcon");
const ListBulletIcon = hugeicon(LeftToRightListBulletIcon, "ListBulletIcon");
const LockClosedIcon = hugeicon(LockPasswordIcon, "LockClosedIcon");
const MinusIcon = hugeicon(MinusSignIcon, "MinusIcon");
const MoonIcon = hugeicon(Moon02Icon, "MoonIcon");
const NumberedListIcon = hugeicon(
  LeftToRightListNumberIcon,
  "NumberedListIcon"
);
const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");
const PhotoIcon = hugeicon(Image01Icon, "PhotoIcon");
const ShareIcon = hugeicon(Share01Icon, "ShareIcon");
const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");
const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");
const StrikethroughIcon = hugeicon(TextStrikethroughIcon, "StrikethroughIcon");
const TagIcon = hugeicon(Tag01Icon, "TagIcon");
const TrashIcon = hugeicon(Delete02Icon, "TrashIcon");
const UnderlineIcon = hugeicon(TextUnderlineIcon, "UnderlineIcon");
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");
const VariableIcon = hugeicon(VariableGlyph, "VariableIcon");
const ViewColumnsIcon = hugeicon(LayoutTable01Icon, "ViewColumnsIcon");
const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

/**
 * The editor's icons by name, so block and menu definitions (plain data) can
 * name an icon without importing React. An explicit map of exactly the icons
 * used, per-icon imports only (CLAUDE.md §5).
 */
const ICONS = {
  "arrow-left": ArrowLeftIcon,
  bold: BoldIcon,
  braces: VariableIcon,
  check: CheckIcon,
  code: CodeBracketIcon,
  "code-xml": CodeBracketSquareIcon,
  columns: ViewColumnsIcon,
  copy: ClipboardDocumentIcon,
  download: ArrowDownTrayIcon,
  ellipsis: EllipsisHorizontalIcon,
  eye: EyeIcon,
  "heading-1": H1Icon,
  "heading-2": H2Icon,
  "heading-3": H3Icon,
  image: PhotoIcon,
  italic: ItalicIcon,
  link: LinkIcon,
  list: ListBulletIcon,
  "list-ordered": NumberedListIcon,
  lock: LockClosedIcon,
  minus: MinusIcon,
  monitor: ComputerDesktopIcon,
  moon: MoonIcon,
  "pen-line": PencilSquareIcon,
  quote: ChatBubbleBottomCenterTextIcon,
  redo: ArrowUturnRightIcon,
  share: ShareIcon,
  "shield-check": ShieldCheckIcon,
  smartphone: DevicePhoneMobileIcon,
  sparkles: SparklesIcon,
  "square-mouse-pointer": CursorArrowRaysIcon,
  strikethrough: StrikethroughIcon,
  tag: TagIcon,
  "trash-2": TrashIcon,
  "triangle-alert": ExclamationTriangleIcon,
  type: Bars3BottomLeftIcon,
  underline: UnderlineIcon,
  undo: ArrowUturnLeftIcon,
  "unfold-vertical": ArrowsUpDownIcon,
  upload: ArrowUpTrayIcon,
  users: UserGroupIcon,
  "align-left": Bars3BottomLeftIcon,
  "align-center": Bars3Icon,
  x: XMarkIcon,
} satisfies Record<string, ComponentType<SVGProps<SVGSVGElement>>>;

export type EditorIconName = keyof typeof ICONS;

export interface EditorIconProps {
  name: EditorIconName;
  size?: number;
}

export function EditorIcon({ name, size = 16 }: EditorIconProps) {
  const Icon = ICONS[name];
  return <Icon aria-hidden="true" width={size} height={size} />;
}
