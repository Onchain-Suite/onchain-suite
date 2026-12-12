import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ProjectTextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}

export function ProjectTextField({
  id,
  label,
  value,
  onChange,
  type,
}: ProjectTextFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
