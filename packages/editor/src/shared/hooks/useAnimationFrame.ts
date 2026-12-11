import { useLayoutEffect, useRef } from "react";

// Module-level: the environment check never changes during a session.
const isBrowser =
  typeof performance !== "undefined" && typeof window !== "undefined";

// Reusable component that also takes dependencies
export const useAnimationFrame = (
  cb?: (p: { time: number; delta: number }) => void
) => {
  const cbRef = useRef<typeof cb>(undefined);
  const frame = useRef<number | undefined>(undefined);
  const init = useRef(isBrowser ? performance.now() : 0);
  const last = useRef(isBrowser ? performance.now() : 0);

  cbRef.current = cb;

  useLayoutEffect(() => {
    if (!isBrowser) return;
    // Defined inside the effect: the loop only touches refs, so the
    // mount-only [] deps are complete and no per-render closure leaks in.
    const animate = (now: number) => {
      cbRef.current?.({
        time: now - init.current,
        delta: now - last.current,
      });
      last.current = now;
      frame.current = requestAnimationFrame(animate);
    };
    frame.current = requestAnimationFrame(animate);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, []);
};
