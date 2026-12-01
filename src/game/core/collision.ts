/** Shared geometric collision helpers used by gameplay entities and arena systems. */

export type Circle = { x: number; y: number; radius: number };

export function circlesOverlap(a: Circle, b: Circle) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const radii = a.radius + b.radius;
  return dx * dx + dy * dy <= radii * radii;
}
