import { CatchModal } from "@/components/CatchModal";
import { usePlotterStore } from "@/store/plotterStore";
import type { ReactNode } from "react";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const catchModalOpen = usePlotterStore((s) => s.catchModalOpen);
  const catchModalHotkey = usePlotterStore((s) => s.catchModalHotkey);
  const hotkeyPulse = usePlotterStore((s) => s.hotkeyPulse);

  return (
    <div
      className={[
        "relative w-screen h-screen overflow-hidden bg-background text-foreground font-body",
        "flex flex-col",
        hotkeyPulse ? "hotkey-pulse-overlay" : "",
      ].join(" ")}
      data-ocid="app-layout"
    >
      {/* Hotkey pulse vignette */}
      {hotkeyPulse && (
        <div
          className="pointer-events-none fixed inset-0 z-50 hotkey-vignette"
          aria-hidden="true"
        />
      )}

      {children}

      {/* Catch modal portal */}
      {catchModalOpen && catchModalHotkey && (
        <CatchModal hotkey={catchModalHotkey} />
      )}
    </div>
  );
}
