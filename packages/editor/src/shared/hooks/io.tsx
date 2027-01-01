import { useCallback } from "react";

export enum KeyboardActions {
  Delete = "Delete",
  Undo = "Undo",
  Redo = "Redo",
  Save = "Save",
  FindRelation = "FindRelation",
}
// Hoisted to module scope: the factory closes over nothing, so hoisting it
// keeps behaviour identical and lets `mount` be reference-stable.
const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  return !!(
    target.isContentEditable ||
    target.closest("input, textarea, select, [contenteditable='true']")
  );
};
const handleKeyboard =
  (on: (action: KeyboardActions) => void) => (event: KeyboardEvent) => {
    const ctrl = event.ctrlKey || event.metaKey;
    // Never hijack the Delete key while the user is editing text in an input
    // or contentEditable area — let the browser delete characters normally.
    if (event.key === "Delete" && !isEditableTarget(event.target)) {
      event.preventDefault();
      on(KeyboardActions.Delete);
    }
    if (event.key === "z" && ctrl && !event.shiftKey) {
      event.preventDefault();
      on(KeyboardActions.Undo);
    }
    if (event.key === "z" && ctrl && event.shiftKey) {
      event.preventDefault();
      on(KeyboardActions.Redo);
    }
    if (event.key === "f" && ctrl) {
      event.preventDefault();
      on(KeyboardActions.FindRelation);
    }
  };

export const useIO = () => {
  // Reference-stable: closes only over the module-level handleKeyboard, so
  // consumers can list `mount` as an effect dependency without
  // re-subscribing the keydown listener on every render.
  const mount = useCallback(
    (actions: Partial<Record<KeyboardActions, () => void>>) => {
      const handler = handleKeyboard((a) => actions[a]?.());
      document.addEventListener("keydown", handler);
      const dispose = () => {
        document.removeEventListener("keydown", handler);
      };
      return {
        dispose,
      };
    },
    []
  );
  return { mount };
};
