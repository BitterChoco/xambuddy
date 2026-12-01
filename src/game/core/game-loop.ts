/** Small frame-advance type and helper shared by game-loop orchestration. */
export type GameLoopFrame = {
  deltaSeconds: number;
  elapsedSeconds: number;
};

export function advanceGameFrame(
  elapsedSeconds: number,
  deltaSeconds: number,
): GameLoopFrame {
  return {
    elapsedSeconds: elapsedSeconds + deltaSeconds,
    deltaSeconds,
  };
}
