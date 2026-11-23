/**
 * Reserved slot for the persistent audio mini-player (Phase 5).
 *
 * It is intentionally empty today: an empty container is honest, whereas a
 * fake player would violate §1 rule 7. Phase 5 mounts the real player here,
 * inside the shell inset, so it can never overlap page content.
 */
export function MiniPlayerSlot() {
  return <div id="mini-player-slot" className="mini-player-slot" aria-hidden="true" />;
}
