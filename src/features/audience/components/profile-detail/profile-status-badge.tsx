import {
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
} from "@/audience/components/profile-detail/profile-detail-icons";
import {
  PROFILE_STATUS_CLASSES,
  profileStatusTone,
} from "@/audience/utils/profile-detail-format";

interface ProfileStatusBadgeProps {
  status: string;
}

export function ProfileStatusBadge({ status }: ProfileStatusBadgeProps) {
  const tone = profileStatusTone(status);
  const StatusIcon =
    tone === "verified"
      ? CheckCircleIcon
      : tone === "pending"
        ? ClockIcon
        : ExclamationCircleIcon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${PROFILE_STATUS_CLASSES[tone]}`}
    >
      <StatusIcon className="h-3 w-3" aria-hidden="true" />
      {status}
    </span>
  );
}
