import { usePlotterStore } from "@/store/plotterStore";
import type { HotkeyAction } from "@/types/plotter";
import { useCallback, useEffect } from "react";

const HOTKEY_MAP: Record<string, HotkeyAction> = {
  " ": "space",
  F1: "f1",
  F2: "f2",
  F3: "f3",
  F4: "f4",
};

export function useHotkeys(enabled = true) {
  const openCatchModal = usePlotterStore((s) => s.openCatchModal);
  const triggerHotkeyPulse = usePlotterStore((s) => s.triggerHotkeyPulse);
  const catchModalOpen = usePlotterStore((s) => s.catchModalOpen);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Don't intercept when typing in inputs
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      const action = HOTKEY_MAP[e.key];
      if (!action) return;

      // Prevent default (e.g., spacebar scroll)
      e.preventDefault();

      // Don't stack modals
      if (catchModalOpen) return;

      triggerHotkeyPulse();
      openCatchModal(action);
    },
    [openCatchModal, triggerHotkeyPulse, catchModalOpen],
  );

  useEffect(() => {
    if (!enabled) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, handleKeyDown]);
}
