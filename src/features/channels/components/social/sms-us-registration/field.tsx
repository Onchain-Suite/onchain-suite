import { Label } from "@/components/ui/label";

interface FieldProps {
  label: string;
  id: string;
  wide?: boolean;
  children: React.ReactNode;
}

export function Field({ label, id, wide, children }: FieldProps) {
  return (
    <div className={`space-y-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
