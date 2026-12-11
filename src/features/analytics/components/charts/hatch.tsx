/** A fine diagonal hatch over a series colour, as in the ReUI donut and ring blocks. */

export const hatchId = (uid: string, key: string) => `${uid}-${key}`;

export const hatchFill = (uid: string, key: string) =>
  `url(#${hatchId(uid, key)})`;

export interface HatchPatternsProps {
  uid: string;
  keys: string[];
}

/** One hatched pattern per series key, in that key's `--color-<key>`. */
export function HatchPatterns({ uid, keys }: HatchPatternsProps) {
  return (
    <defs>
      {keys.map((key) => (
        <pattern
          key={key}
          id={hatchId(uid, key)}
          width={4}
          height={4}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width={4} height={4} fill={`var(--color-${key})`} />
          <rect width={1} height={4} fill="var(--card)" fillOpacity={0.2} />
        </pattern>
      ))}
    </defs>
  );
}
