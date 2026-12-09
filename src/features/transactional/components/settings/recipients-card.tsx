const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";

const RULES: { title: string; body: string }[] = [
  {
    title: "A hard bounce or a spam complaint",
    body: "The address is suppressed for this workspace. Later sends to it are skipped and show as suppressed in the log.",
  },
  {
    title: "An unsubscribe from marketing",
    body: "Has no effect here. Transactional mail is about the person's own account, so it still goes.",
  },
  {
    title: "A wallet with no shared email",
    body: "Nothing is sent. The API answers RECIPIENT_NOT_RESOLVABLE, and a chain trigger logs the recipient as having no email.",
  },
  {
    title: "Promotional wording",
    body: "Every send is scored. Mail that reads like marketing is flagged for review, not blocked.",
  },
];

/** Who gets what: suppression and resolution rules, as the backend applies them. */
export function RecipientsCard() {
  return (
    <section className={CARD} aria-labelledby="tx-who-title">
      <h2 id="tx-who-title" className="text-sm font-semibold text-foreground">
        Who gets what
      </h2>
      <ul className="mt-3 flex flex-col gap-2.5">
        {RULES.map((r) => (
          <li key={r.title} className="text-[12.5px] leading-relaxed">
            <span className="font-medium text-foreground">{r.title}</span>
            <span className="block text-ink-tertiary">{r.body}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
