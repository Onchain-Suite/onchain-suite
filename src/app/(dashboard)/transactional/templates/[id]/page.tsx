import { TransactionalTemplatePage } from "@/features/transactional/pages";

/** `/transactional/templates/<id or alias>`: one template's editor. */
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TransactionalTemplatePage id={id} />;
}
