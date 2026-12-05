interface WhatsAppMockupProps {
  templateName: string | undefined;
  languageCode: string | undefined;
}

/** The approved WhatsApp template the send will use. */
export function WhatsAppMockup({
  templateName,
  languageCode,
}: WhatsAppMockupProps) {
  return (
    <div className="flex min-h-[320px] flex-col justify-end gap-2 bg-muted/40 p-4">
      <div className="max-w-[80%] self-start rounded-2xl rounded-bl-md bg-card px-3 py-2 text-sm text-foreground shadow-sm">
        {(templateName ?? "").trim().length > 0 ? (
          <>
            <div className="font-medium">Template: {templateName}</div>
            <div className="mt-1 text-xs text-muted-foreground">
              Language: {(languageCode ?? "en_US").trim() || "en_US"}. The
              message is the template as approved in Meta.
            </div>
          </>
        ) : (
          "Choose an approved WhatsApp template in the composer."
        )}
      </div>
    </div>
  );
}
