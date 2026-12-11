import styled from "@emotion/styled";
import React, { KeyboardEvent, useCallback } from "react";

/**
 * Visual reset so a real <button> renders with the same metrics as the
 * styled div it replaces. Consumers add their own layout (display, size,
 * colors) on top via styled(InteractiveButton).
 * Defaults to type="button" so a bare button inside a future <form> never
 * implicitly submits; callers may still override via the `type` prop.
 */
const BaseButton = styled.button`
  appearance: none;
  background: transparent;
  border: none;
  padding: 0;
  margin: 0;
  font: inherit;
  color: inherit;
  text-align: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.L2};
    outline-offset: 2px;
    border-radius: ${({ theme }) => theme.border.primary.radius};
  }
  &:focus:not(:focus-visible) {
    outline: none;
  }
`;

export const InteractiveButton = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<"button">
>(({ type = "button", ...props }, ref) => (
  <BaseButton ref={ref} type={type} {...props} />
));
InteractiveButton.displayName = "InteractiveButton";

/**
 * For elements that MUST stay a non-button tag (e.g. they wrap other
 * interactive children, or the tag is load-bearing for a DOM query):
 * spread these props to get real button semantics — role, keyboard
 * focusability, and Enter/Space activation.
 */
export const useButtonA11y = (onActivate?: () => void) => {
  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      // Only activate when the element ITSELF is focused — never when a
      // nested focusable child (e.g. a rename input) receives the key.
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        onActivate?.();
      }
    },
    [onActivate]
  );
  return {
    role: "button" as const,
    tabIndex: 0,
    onKeyDown,
  };
};

/** Convenience wrapper: a non-button element with button semantics. */
export const InteractiveRoleDiv = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { onActivate?: () => void }
>(({ onActivate, onKeyDown, ...props }, ref) => {
  const a11y = useButtonA11y(onActivate);
  return (
    <div
      ref={ref}
      {...a11y}
      {...props}
      onKeyDown={(e) => {
        a11y.onKeyDown(e);
        onKeyDown?.(e);
      }}
    />
  );
});
InteractiveRoleDiv.displayName = "InteractiveRoleDiv";
