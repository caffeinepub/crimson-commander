import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePlotterStore } from "@/store/plotterStore";
import type { CatchSpecies, HotkeyAction } from "@/types/plotter";
import { HOTKEY_SPECIES, SPECIES_LABELS } from "@/types/plotter";
import { useState } from "react";

const SPECIES_LIST: CatchSpecies[] = [
  "redfish",
  "speckled-trout",
  "flounder",
  "sheepshead",
  "black-drum",
  "other",
];

interface CatchModalProps {
  hotkey: HotkeyAction;
}

export function CatchModal({ hotkey }: CatchModalProps) {
  const closeCatchModal = usePlotterStore((s) => s.closeCatchModal);
  const addCatchEvent = usePlotterStore((s) => s.addCatchEvent);
  const telemetry = usePlotterStore((s) => s.currentTelemetry);
  const position = usePlotterStore((s) => s.vesselPosition);

  const defaultSpecies = HOTKEY_SPECIES[hotkey];
  const [species, setSpecies] = useState<CatchSpecies>(defaultSpecies);
  const [weight, setWeight] = useState("");
  const [notes, setNotes] = useState("");

  const captureTime = Date.now();

  const handleLog = () => {
    addCatchEvent({
      id: crypto.randomUUID(),
      timestamp: captureTime,
      heading: telemetry.heading,
      lat: position.lat,
      lon: position.lon,
      depth: telemetry.depth,
      waterTemp: telemetry.waterTemp,
      species,
      weight: weight ? Number.parseFloat(weight) : undefined,
      notes: notes || undefined,
      synced: false,
      hotkey,
    });
    closeCatchModal();
  };

  const hotkeyLabel = hotkey === "space" ? "SPACE" : hotkey.toUpperCase();
  const tsFormatted = new Date(captureTime).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const msStr = String(captureTime).slice(-3);

  return (
    <Dialog open onOpenChange={(open) => !open && closeCatchModal()}>
      <DialogContent
        className="max-w-md bg-card border-accent/40 shadow-2xl"
        data-ocid="catch-modal"
      >
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className="font-mono text-accent border-accent/60 px-2 py-0.5 text-xs tracking-widest"
            >
              [{hotkeyLabel}]
            </Badge>
            <DialogTitle className="font-mono text-foreground tracking-wide text-base">
              LOG CATCH EVENT
            </DialogTitle>
          </div>
          {/* Timestamp display */}
          <div className="mt-2 font-mono text-xs text-muted-foreground border border-border/50 rounded px-3 py-2 bg-background/60 flex gap-4">
            <span>
              <span className="text-muted-foreground/60">TIME </span>
              <span className="text-foreground">{tsFormatted}</span>
              <span className="text-accent">.{msStr}</span>
            </span>
            <span>
              <span className="text-muted-foreground/60">HDG </span>
              <span className="text-foreground">
                {telemetry.heading.toFixed(1)}°
              </span>
            </span>
            <span>
              <span className="text-muted-foreground/60">DEPTH </span>
              <span className="text-foreground">
                {telemetry.depth.toFixed(1)}ft
              </span>
            </span>
          </div>
        </DialogHeader>

        <div className="space-y-4 mt-1">
          {/* Species selector */}
          <div>
            <Label className="font-mono text-xs text-muted-foreground tracking-widest mb-2 block">
              SPECIES
            </Label>
            <div className="grid grid-cols-3 gap-1.5" data-ocid="species-grid">
              {SPECIES_LIST.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setSpecies(s)}
                  data-ocid={`species-${s}`}
                  className={[
                    "py-1.5 px-2 rounded text-xs font-mono tracking-wide border transition-smooth",
                    species === s
                      ? "bg-accent/20 border-accent text-accent"
                      : "bg-background/40 border-border/50 text-muted-foreground hover:border-primary/50 hover:text-foreground",
                  ].join(" ")}
                >
                  {SPECIES_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          {/* Weight */}
          <div>
            <Label
              htmlFor="catch-weight"
              className="font-mono text-xs text-muted-foreground tracking-widest mb-1.5 block"
            >
              WEIGHT (lbs){" "}
              <span className="text-muted-foreground/40">— optional</span>
            </Label>
            <Input
              id="catch-weight"
              type="number"
              min="0"
              step="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="0.0"
              className="font-mono bg-background/60 border-border/60 text-foreground"
              data-ocid="catch-weight-input"
            />
          </div>

          {/* Notes */}
          <div>
            <Label
              htmlFor="catch-notes"
              className="font-mono text-xs text-muted-foreground tracking-widest mb-1.5 block"
            >
              NOTES <span className="text-muted-foreground/40">— optional</span>
            </Label>
            <Input
              id="catch-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Structure hit, bait type, conditions..."
              className="font-mono bg-background/60 border-border/60 text-foreground text-sm"
              data-ocid="catch-notes-input"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button
              onClick={handleLog}
              className="flex-1 font-mono tracking-widest bg-accent text-accent-foreground hover:bg-accent/90"
              data-ocid="catch-submit-btn"
            >
              LOG CATCH
            </Button>
            <Button
              variant="outline"
              onClick={closeCatchModal}
              className="font-mono tracking-widest border-border/60"
              data-ocid="catch-cancel-btn"
            >
              CANCEL
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
