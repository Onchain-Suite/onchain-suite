interface SmsMockupProps {
  body: string | undefined;
}

/** An SMS bubble. */
export function SmsMockup({ body }: SmsMockupProps) {
  return (
    <div className="flex min-h-[320px] flex-col justify-end gap-2 bg-muted/40 p-4">
      <div className="max-w-[80%] self-start whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-card px-3 py-2 text-sm text-foreground shadow-sm">
        {(body ?? "").trim().length > 0 ? body : "Your SMS will appear here."}
      </div>
    </div>
  );
}
