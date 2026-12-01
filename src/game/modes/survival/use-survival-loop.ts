import { useEffect, useRef } from "react";

/** Runs a latest-value frame callback on a throttled requestAnimationFrame loop. */
export function useSurvivalLoop(
  onFrame: (timestamp: number) => void,
  framesPerSecond = 60,
) {
  const callbackRef = useRef(onFrame);
  const lastFrameRef = useRef(0);

  useEffect(() => {
    callbackRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    let animationFrame = 0;
    const frameInterval = 1000 / framesPerSecond;

    const tick = (timestamp: number) => {
      if (
        lastFrameRef.current > 0 &&
        timestamp - lastFrameRef.current < frameInterval
      ) {
        animationFrame = requestAnimationFrame(tick);
        return;
      }
      lastFrameRef.current = timestamp;
      callbackRef.current(timestamp);
      animationFrame = requestAnimationFrame(tick);
    };

    animationFrame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animationFrame);
      lastFrameRef.current = 0;
    };
  }, [framesPerSecond]);
}
