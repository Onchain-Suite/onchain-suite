import { NsShell } from "./ns-shell";
import { HomeBody } from "./site-bundle";

/**
 * Redesigned marketing home ("ns" design) under the retained legacy navbar.
 * Phase 1 of the site redesign. HomeBody mounts its own motion script once its
 * browser-only demo panels exist (TE-06).
 */
export function NsHome() {
  return (
    <NsShell>
      <HomeBody />
    </NsShell>
  );
}

export default NsHome;
