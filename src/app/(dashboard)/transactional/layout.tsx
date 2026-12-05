import { TransactionalShell } from "@/transactional/pages";

export const dynamic = "force-dynamic";

export default function TransactionalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TransactionalShell>{children}</TransactionalShell>;
}
