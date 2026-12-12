/** An unknown value: a dash for sighted users, "No data" for screen readers. */
export function MissingValue() {
  return (
    <>
      <span aria-hidden="true">-</span>
      <span className="sr-only">No data</span>
    </>
  );
}
