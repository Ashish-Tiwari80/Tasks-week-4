/**
 * Computes an order value that sits between two neighbors, so a drag-drop
 * move only ever needs to persist ONE record instead of re-indexing a whole list.
 * Falls back to a wide gap when there's no neighbor on that side.
 */
export function midpointOrder(prevOrder: number | undefined, nextOrder: number | undefined): number {
  if (prevOrder === undefined && nextOrder === undefined) return 1000;
  if (prevOrder === undefined) return nextOrder! - 1000;
  if (nextOrder === undefined) return prevOrder + 1000;
  return (prevOrder + nextOrder) / 2;
}
