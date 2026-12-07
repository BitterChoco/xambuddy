/** Shared math helpers for survival-mode simulation and spawning. */

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function getEntityDepthIndex(y: number, baseOffset = 0) {
  return Math.floor(y + baseOffset);
}

export function getSegmentCircleEntryTime(
  start: { x: number; y: number },
  end: { x: number; y: number },
  center: { x: number; y: number },
  radius: number,
) {
  const offsetX = start.x - center.x;
  const offsetY = start.y - center.y;
  const radiusSquared = radius * radius;
  if (offsetX * offsetX + offsetY * offsetY <= radiusSquared) return 0;

  const segmentX = end.x - start.x;
  const segmentY = end.y - start.y;
  const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;
  if (segmentLengthSquared === 0) return null;

  const linearTerm = 2 * (offsetX * segmentX + offsetY * segmentY);
  const discriminant =
    linearTerm * linearTerm -
    4 *
      segmentLengthSquared *
      (offsetX * offsetX + offsetY * offsetY - radiusSquared);
  if (discriminant < 0) return null;

  const entryTime =
    (-linearTerm - Math.sqrt(discriminant)) / (2 * segmentLengthSquared);
  return entryTime >= 0 && entryTime <= 1 ? entryTime : null;
}
