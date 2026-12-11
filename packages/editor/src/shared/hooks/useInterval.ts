import { useEffect, useRef } from "react";

export const useInterval = (
  callback: () => void,
  delay: number | null,
  deps: any[]
) => {
  const savedCallback = useRef(callback);
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);
  useEffect(() => {
    if (!delay && delay !== 0) {
      return;
    }
    const id = setInterval(() => savedCallback.current(), delay);
    return () => clearInterval(id);
    // reason: the caller-supplied `deps` spread cannot be statically
    // verified; the callback itself is always read through savedCallback,
    // so the spread only controls when the timer restarts — by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, ...deps]);
};
