import { TableSkeleton } from "@/shared/components/page/page-skeleton";

/** Inside the Transactional layout: the header and tabs stay, the tab body loads. */
export default function TransactionalLoading() {
  return (
    <div aria-hidden="true">
      <TableSkeleton rows={4} />
    </div>
  );
}
