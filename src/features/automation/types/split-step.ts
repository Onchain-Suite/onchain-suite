export interface SplitVariant {
  label: string;
  weight: number;
}

/** Row keys that stay with their row while variants are added and removed. */
export interface VariantKeys {
  ids: string[];
  /** The number the next new key is minted from. */
  next: number;
}
