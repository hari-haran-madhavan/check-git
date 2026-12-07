/**
 * Editor UX settings (snapping, zoom limits). These are interaction preferences, not domain data.
 *
 * NEW_ITEM_DEFAULTS are placeholders used when the user drops a new partition/door.
 * TODO: replace with defaults from the selected partition system in the catalog (data-driven),
 * per CLAUDE.md §3 ("hardcoded constants must be data-driven lookups").
 */
export const GRID_SNAP_MM = 50;
export const ENDPOINT_SNAP_PX = 10;
export const MIN_SCALE = 0.005; // screen px per mm
export const MAX_SCALE = 2;

export const NEW_ITEM_DEFAULTS = {
  partitionHeight: 2700,
  doorWidth: 900,
  doorHeight: 2100,
} as const;
