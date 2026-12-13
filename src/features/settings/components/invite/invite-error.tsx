import { Button } from "@/components/ui/button";

interface InviteErrorProps {
  title: string;
  message: string;
  onContinue: () => void;
}

export function InviteError({ title, message, onContinue }: InviteErrorProps) {
  return (
    <>
      <div
        aria-hidden="true"
        className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-error-bg text-error"
      >
        !
      </div>
      <h1 className="text-lg font-semibold text-foreground">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" className="mt-6 w-full" onClick={onContinue}>
        Go to dashboard
      </Button>
    </>
  );
}
