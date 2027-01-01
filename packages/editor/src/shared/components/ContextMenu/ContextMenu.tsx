import { AnimatePresence } from "framer-motion";
import React, { useEffect, useRef } from "react";
import { useLayer, TriggerProps, LayerProps } from "react-laag";

export const ContextMenu: React.FC<{
  isOpen: boolean;
  close: () => void;
  Trigger: ({
    triggerProps,
  }: {
    triggerProps: TriggerProps;
  }) => React.JSX.Element;
  children: ({ layerProps }: { layerProps: LayerProps }) => React.JSX.Element;
}> = ({ children, Trigger, isOpen, close }) => {
  // helper function to close the menu
  // `close` is usually an inline callback; keep it in a ref so the Escape
  // listener only subscribes while the menu is open.
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);
  const { renderLayer, triggerProps, layerProps } = useLayer({
    isOpen,
    onOutsideClick: close, // close the menu when the user clicks outside
    auto: true,
    placement: "bottom-start",
    containerOffset: 8,
    triggerOffset: 8,
    arrowOffset: 8,
    // automatically find the best placement
  });

  // Again, we're using framer-motion for the transition effect
  return (
    <>
      {Trigger({ triggerProps })}
      {renderLayer(
        <AnimatePresence>{isOpen && children({ layerProps })}</AnimatePresence>
      )}
    </>
  );
};
