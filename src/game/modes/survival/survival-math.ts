/** Shared math helpers for survival-mode simulation and spawning. */

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}