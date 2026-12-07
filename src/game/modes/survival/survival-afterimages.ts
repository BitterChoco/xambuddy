import type { Vector } from "@/game/modes/survival/survival-types";

type AfterimageTrailLength = "boost" | "dash";
type Afterimage = Vector & { opacity: number };

export function getAfterimageTrail(
  position: Vector,
  direction: Vector,
  radius: number,
  length: AfterimageTrailLength,
): Afterimage[] {
  const magnitude = Math.hypot(direction.x, direction.y);
  if (magnitude < 0.1) return [];

  const count = length === "dash" ? 5 : 3;
  const spacing = radius * (length === "dash" ? 0.95 : 0.25);
  const initialOpacity = length === "dash" ? 0.34 : 0.24;

  return Array.from({ length: count }, (_, index) => {
    const distance = spacing * (index + 1);
    return {
      x: position.x - (direction.x / magnitude) * distance,
      y: position.y - (direction.y / magnitude) * distance,
      opacity: initialOpacity * (1 - index / count),
    };
  });
}
