import { BrandLogoImage } from "./brand-logo-image";
import { FaviconMark } from "./favicon-mark";
import type {
  SupportGroup,
  SupportTile,
} from "@/website/utils/support-catalog";

// The .logos grid is five columns on desktop: pad each group's last row with
// empty cells (hidden on the two-column mobile grid by ns.css), and an odd
// group with one more on mobile only (integration-help.css).
const COLS = 5;

interface TileMarkProps {
  tile: SupportTile;
}

/** The tile's picture: a logo file, a favicon, our mark, or a monogram. */
function TileMark({ tile }: TileMarkProps) {
  const letter = tile.name[0]?.toUpperCase() ?? "";
  if (tile.logo) return <BrandLogoImage logo={tile.logo} box={40} />;
  if (tile.favicon)
    return (
      <span className="sp-favicon" aria-hidden="true">
        <FaviconMark src={tile.favicon} letter={letter} size={32} />
      </span>
    );
  if (tile.ours)
    return (
      <span className="sp-ours" aria-hidden="true">
        <svg className="sp-ours-mark" focusable="false">
          <use href="#ocs-mark" fill="url(#mg)" />
        </svg>
      </span>
    );
  return (
    <span className="sp-mono" aria-hidden="true">
      {letter}
    </span>
  );
}

export interface IntegrationGroupProps {
  group: SupportGroup;
}

/**
 * One category of the support integration grid: a heading, then a tile per
 * integration that opens it in the app. Tiles reuse the site's .logos grid so
 * they match the partner rows elsewhere on the site.
 */
export function IntegrationGroup({ group }: IntegrationGroupProps) {
  const headingId = `sp-g-${group.id}`;
  const fillers = (COLS - (group.tiles.length % COLS)) % COLS;
  return (
    <section className="sp-group" aria-labelledby={headingId}>
      <h3 className="sp-group-h" id={headingId}>
        {group.label} <span className="sp-chip-n">{group.tiles.length}</span>
      </h3>
      {/* Anchors sit directly in .logos (the site's grid styles its direct
          children). */}
      <div className="logos sp-int">
        {group.tiles.map((t) => (
          <a key={t.id} href={t.href}>
            <TileMark tile={t} />
            <span>
              {t.name}
              <span className="sr-only">, open in the OnchainSuite app</span>
            </span>
          </a>
        ))}
        {Array.from({ length: fillers }, (_, i) => (
          <div key={`fill-${i}`} className="fill desk" aria-hidden="true" />
        ))}
        {group.tiles.length % 2 === 1 ? (
          <div className="fill sp-fill-mob" aria-hidden="true" />
        ) : null}
      </div>
    </section>
  );
}
