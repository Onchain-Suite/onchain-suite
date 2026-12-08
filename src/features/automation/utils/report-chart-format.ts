export const formatCount = (value: number) => value.toLocaleString();

/** Long automation names would eat the category axis; the tooltip and the table
 *  below carry the full name. */
export const axisLabel = (name: string, max = 22) =>
  name.length > max ? `${name.slice(0, max - 1)}…` : name;
