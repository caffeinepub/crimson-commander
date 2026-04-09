import { Badge } from "@/components/ui/badge";
import { usePlotterStore } from "@/store/plotterStore";
import type { OverlayType } from "@/types/plotter";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// ─── Bathymetry Grid Generation ──────────────────────────────────────────────
// Gulf of Mexico-style: deep channel through center, shallow shelves NE and SW

const GRID_SIZE = 50;

function generateBathyGrid(): number[][] {
  const grid: number[][] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    grid[row] = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      const nx = col / (GRID_SIZE - 1); // 0..1
      const ny = row / (GRID_SIZE - 1); // 0..1
      // Deep central channel runs diagonally NW to SE
      const channelDist = Math.abs((nx - ny) * 0.7 + 0.05);
      const channel = Math.exp(-channelDist * channelDist * 12) * 100;
      // Shallow NE shelf
      const neShelf =
        Math.exp(-((nx - 0.85) ** 2 + (ny - 0.12) ** 2) * 18) * 60;
      // Shallow SW shelf
      const swShelf = Math.exp(-((nx - 0.1) ** 2 + (ny - 0.88) ** 2) * 12) * 50;
      // Noise
      const n1 = Math.sin(nx * 17.3 + ny * 11.7) * 8;
      const n2 = Math.cos(nx * 7.1 - ny * 13.9) * 5;
      const n3 = Math.sin((nx + ny) * 22.1) * 3;
      const raw = channel + n1 + n2 + n3 - neShelf * 0.5 - swShelf * 0.4;
      grid[row][col] = Math.max(2, Math.min(120, raw));
    }
  }
  return grid;
}

const BATH_GRID = generateBathyGrid();

// Drag line history — static mock data
const DRAG_LINES = [
  {
    points: [
      { gx: 0.22, gy: 0.28 },
      { gx: 0.38, gy: 0.42 },
      { gx: 0.55, gy: 0.58 },
    ],
    timestamp: Date.now() - 1000 * 60 * 90,
    label: "09:14 — Trawl A",
  },
  {
    points: [
      { gx: 0.35, gy: 0.18 },
      { gx: 0.52, gy: 0.32 },
      { gx: 0.7, gy: 0.48 },
    ],
    timestamp: Date.now() - 1000 * 60 * 45,
    label: "10:01 — Trawl B",
  },
  {
    points: [
      { gx: 0.12, gy: 0.6 },
      { gx: 0.28, gy: 0.71 },
      { gx: 0.46, gy: 0.79 },
    ],
    timestamp: Date.now() - 1000 * 60 * 20,
    label: "10:36 — Trawl C",
  },
];

// ─── Color mapping ────────────────────────────────────────────────────────────
function depthColor(depth: number, alpha = 1): string {
  if (depth < 10) {
    // Shallow: dark teal
    const t = depth / 10;
    return `oklch(${0.32 - t * 0.06} ${0.1 + t * 0.04} ${192 - t * 8} / ${alpha})`;
  }
  if (depth < 40) {
    // Mid: transitioning to deep blue
    const t = (depth - 10) / 30;
    return `oklch(${0.26 - t * 0.08} ${0.12 - t * 0.02} ${220 + t * 20} / ${alpha})`;
  }
  // Deep: near-black navy
  const t = Math.min(1, (depth - 40) / 80);
  return `oklch(${0.18 - t * 0.06} ${0.08 - t * 0.04} ${240 + t * 10} / ${alpha})`;
}

// ─── Draw functions ───────────────────────────────────────────────────────────
interface ViewState {
  panX: number;
  panY: number;
  zoom: number;
}

function worldToScreen(
  gx: number,
  gy: number,
  w: number,
  h: number,
  view: ViewState,
) {
  const baseX = gx * w;
  const baseY = gy * h;
  const cx = w / 2;
  const cy = h / 2;
  return {
    sx: (baseX - cx) * view.zoom + cx + view.panX,
    sy: (baseY - cy) * view.zoom + cy + view.panY,
  };
}

function drawBathymetry(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  view: ViewState,
) {
  const cellW = (w / GRID_SIZE) * view.zoom;
  const cellH = (h / GRID_SIZE) * view.zoom;

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const gx = col / GRID_SIZE;
      const gy = row / GRID_SIZE;
      const { sx, sy } = worldToScreen(gx, gy, w, h, view);
      const depth = BATH_GRID[row][col];
      ctx.fillStyle = depthColor(depth);
      ctx.fillRect(
        sx - cellW * 0.5,
        sy - cellH * 0.5,
        cellW + 0.5,
        cellH + 0.5,
      );
    }
  }

  // Depth contour lines at key intervals
  const contours = [10, 20, 35, 50, 75, 100];
  ctx.save();
  ctx.lineWidth = 0.8;

  for (const targetDepth of contours) {
    ctx.strokeStyle =
      targetDepth <= 20
        ? "oklch(0.50 0.10 200 / 0.45)"
        : "oklch(0.45 0.12 240 / 0.30)";
    ctx.setLineDash(targetDepth <= 20 ? [] : [4, 4]);
    ctx.beginPath();
    let started = false;

    // March along rows connecting iso-depth pixels
    for (let row = 0; row < GRID_SIZE - 1; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const d0 = BATH_GRID[row][col];
        const d1 = BATH_GRID[row + 1][col];
        if (d0 < targetDepth !== d1 < targetDepth) {
          const t = (targetDepth - d0) / (d1 - d0);
          const gy = (row + t) / GRID_SIZE;
          const gx = col / GRID_SIZE;
          const { sx, sy } = worldToScreen(gx, gy, w, h, view);
          if (!started) {
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        }
      }
    }
    ctx.stroke();
    ctx.beginPath();
    started = false;

    // Scan columns
    for (let col = 0; col < GRID_SIZE - 1; col++) {
      for (let row = 0; row < GRID_SIZE; row++) {
        const d0 = BATH_GRID[row][col];
        const d1 = BATH_GRID[row][col + 1];
        if (d0 < targetDepth !== d1 < targetDepth) {
          const t = (targetDepth - d0) / (d1 - d0);
          const gx = (col + t) / GRID_SIZE;
          const gy = row / GRID_SIZE;
          const { sx, sy } = worldToScreen(gx, gy, w, h, view);
          if (!started) {
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        }
      }
    }
    ctx.stroke();
  }

  ctx.setLineDash([]);
  ctx.restore();

  // Label contours in the top-left area
  ctx.save();
  ctx.font = "9px 'Geist Mono', monospace";
  ctx.fillStyle = "oklch(0.60 0.08 240 / 0.7)";
  contours.forEach((d, i) => {
    ctx.fillText(`${d}ft`, 8, 14 + i * 14);
  });
  ctx.restore();
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  view: ViewState,
) {
  ctx.save();
  ctx.strokeStyle = "oklch(0.45 0.05 240 / 0.18)";
  ctx.lineWidth = 0.5;
  const step = Math.round((w / 8) * view.zoom);
  const offsetX = ((view.panX % step) + step) % step;
  const offsetY = ((view.panY % step) + step) % step;

  for (let x = offsetX; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = offsetY; y <= h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMoonPhase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  view: ViewState,
) {
  ctx.save();
  // Amber tidal overlay on shallow zones
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const depth = BATH_GRID[row][col];
      if (depth < 20) {
        const gx = col / GRID_SIZE;
        const gy = row / GRID_SIZE;
        const { sx, sy } = worldToScreen(gx, gy, w, h, view);
        const cellW = (w / GRID_SIZE) * view.zoom;
        const cellH = (h / GRID_SIZE) * view.zoom;
        const alpha = (1 - depth / 20) * 0.28;
        ctx.fillStyle = `oklch(0.68 0.19 52 / ${alpha})`;
        ctx.fillRect(sx - cellW * 0.5, sy - cellH * 0.5, cellW + 1, cellH + 1);
      }
    }
  }

  // Moon icon + phase label (top-left corner — offset from contour labels)
  ctx.font = "bold 11px 'Geist Mono', monospace";
  ctx.fillStyle = "oklch(0.78 0.14 52 / 0.9)";
  ctx.fillText("☽ TIDE +0.4ft", 8, h - 14);
  ctx.restore();
}

function drawDragLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  view: ViewState,
) {
  ctx.save();
  ctx.setLineDash([6, 3]);
  ctx.lineWidth = 1.5;

  for (const line of DRAG_LINES) {
    ctx.strokeStyle = "oklch(0.68 0.19 52 / 0.55)";
    ctx.beginPath();
    for (let i = 0; i < line.points.length; i++) {
      const { gx, gy } = line.points[i];
      const { sx, sy } = worldToScreen(gx, gy, w, h, view);
      i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Endpoint dot
    const last = line.points[line.points.length - 1];
    const { sx, sy } = worldToScreen(last.gx, last.gy, w, h, view);
    ctx.fillStyle = "oklch(0.68 0.19 52 / 0.8)";
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();

    // Timestamp label
    const ts = new Date(line.timestamp);
    const label = ts.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    ctx.setLineDash([]);
    ctx.font = "9px 'Geist Mono', monospace";
    ctx.fillStyle = "oklch(0.68 0.19 52 / 0.75)";
    ctx.fillText(label, sx + 6, sy - 4);
    ctx.setLineDash([6, 3]);
  }

  ctx.setLineDash([]);
  ctx.restore();
}

function drawVessel(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  heading: number,
  pulsePhase: number,
) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(((heading - 90) * Math.PI) / 180);

  // Pulse ring — animates outward
  const pulseR = 16 + pulsePhase * 20;
  const pulseAlpha = 0.4 * (1 - pulsePhase);
  ctx.beginPath();
  ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
  ctx.strokeStyle = `oklch(0.45 0.18 240 / ${pulseAlpha})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Glow fill
  const glowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
  glowGrad.addColorStop(0, "oklch(0.45 0.18 240 / 0.35)");
  glowGrad.addColorStop(1, "transparent");
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  // Vessel body — triangle pointing up (north == bow)
  ctx.beginPath();
  ctx.moveTo(0, -14); // bow
  ctx.lineTo(-8, 8); // port stern
  ctx.lineTo(0, 4); // stern center notch
  ctx.lineTo(8, 8); // starboard stern
  ctx.closePath();
  ctx.fillStyle = "oklch(0.85 0.20 200)";
  ctx.fill();
  ctx.strokeStyle = "oklch(1 0 0 / 0.85)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Bow indicator dot
  ctx.beginPath();
  ctx.arc(0, -14, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = "oklch(1 0 0 / 0.9)";
  ctx.fill();

  ctx.restore();
}

function drawCompassRose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  heading: number,
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Background disc
  const bgGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r + 4);
  bgGrad.addColorStop(0, "oklch(0.22 0.04 240 / 0.92)");
  bgGrad.addColorStop(1, "oklch(0.14 0.02 240 / 0.85)");
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "oklch(0.40 0.10 240 / 0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Tick marks (rotate with heading so N always points north on screen)
  ctx.rotate((-heading * Math.PI) / 180);

  for (let deg = 0; deg < 360; deg += 10) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 90 === 0;
    const inner = r - (isMajor ? 10 : 5);
    ctx.beginPath();
    ctx.moveTo(Math.sin(rad) * inner, -Math.cos(rad) * inner);
    ctx.lineTo(Math.sin(rad) * (r - 1), -Math.cos(rad) * (r - 1));
    ctx.strokeStyle = isMajor
      ? "oklch(0.70 0.08 240 / 0.8)"
      : "oklch(0.50 0.05 240 / 0.5)";
    ctx.lineWidth = isMajor ? 1.5 : 0.8;
    ctx.stroke();
  }

  // Cardinal labels
  const cards = [
    { label: "N", angle: 0, color: "oklch(0.68 0.19 52)" },
    { label: "E", angle: 90, color: "oklch(0.65 0.05 240)" },
    { label: "S", angle: 180, color: "oklch(0.60 0.05 240)" },
    { label: "W", angle: 270, color: "oklch(0.65 0.05 240)" },
  ];
  ctx.font = "bold 9px 'Geist Mono', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const { label, angle, color } of cards) {
    const rad = (angle * Math.PI) / 180;
    const d = r - 16;
    ctx.fillStyle = color;
    ctx.fillText(label, Math.sin(rad) * d, -Math.cos(rad) * d);
  }

  // Heading triangle pointer (fixed at top, doesn't rotate with ticks)
  ctx.rotate((heading * Math.PI) / 180); // undo rotation for pointer
  ctx.beginPath();
  ctx.moveTo(0, -(r + 2));
  ctx.lineTo(-4, -(r - 8));
  ctx.lineTo(4, -(r - 8));
  ctx.closePath();
  ctx.fillStyle = "oklch(0.85 0.18 200)";
  ctx.fill();

  ctx.restore();

  // Heading readout below compass
  ctx.save();
  ctx.font = "bold 10px 'Geist Mono', monospace";
  ctx.fillStyle = "oklch(0.85 0.10 240 / 0.85)";
  ctx.textAlign = "center";
  ctx.fillText(
    `${Math.round(heading).toString().padStart(3, "0")}°`,
    cx,
    cy + r + 14,
  );
  ctx.restore();
}

// ─── Overlay toggle config ────────────────────────────────────────────────────
const OVERLAY_LABELS: Record<OverlayType, string> = {
  "moon-phase": "MOON/TIDE",
  "drag-lines": "DRAG LINES",
  "depth-contours": "CONTOURS",
  grid: "GRID",
};
const ALL_OVERLAYS: OverlayType[] = [
  "depth-contours",
  "drag-lines",
  "moon-phase",
  "grid",
];

interface MapPaneProps {
  activeOverlays: Set<OverlayType>;
  onToggleOverlay: (o: OverlayType) => void;
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function MapPane({ activeOverlays, onToggleOverlay }: MapPaneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const pulseRef = useRef(0); // 0..1 continuous cycle

  const position = usePlotterStore((s) => s.vesselPosition);
  const navLog = usePlotterStore((s) => s.navLog);
  const telemetry = usePlotterStore((s) => s.currentTelemetry);

  // Depth sounding at vessel position — interpolated from grid, updated ~100ms
  const [soundedDepth, setSoundedDepth] = useState(telemetry.depth);

  // Pan / zoom state
  const [view, setView] = useState<ViewState>({ panX: 0, panY: 0, zoom: 1 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  // Pre-cache vessel grid position (0..1)
  const vesselGX = useMemo(
    () => 0.5 + (position.lon - -90.1234) * 0.4,
    [position.lon],
  );
  const vesselGY = useMemo(
    () => 0.5 - (position.lat - 29.4567) * 0.4,
    [position.lat],
  );

  // Sample bathymetry grid at vessel position every 100ms
  useEffect(() => {
    const id = setInterval(() => {
      const col = Math.round(
        Math.max(0, Math.min(GRID_SIZE - 1, vesselGX * GRID_SIZE)),
      );
      const row = Math.round(
        Math.max(0, Math.min(GRID_SIZE - 1, vesselGY * GRID_SIZE)),
      );
      setSoundedDepth(BATH_GRID[row][col]);
    }, 100);
    return () => clearInterval(id);
  }, [vesselGX, vesselGY]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width: w, height: h } = canvas;

    // Base bathymetry grid
    drawBathymetry(ctx, w, h, view);

    // Optional overlays (order matters)
    if (activeOverlays.has("grid")) drawGrid(ctx, w, h, view);
    if (activeOverlays.has("moon-phase")) drawMoonPhase(ctx, w, h, view);
    if (activeOverlays.has("drag-lines")) drawDragLines(ctx, w, h, view);

    // Catch event markers from nav log
    const catchEntries = navLog.filter((e) => e.type === "catch").slice(0, 30);
    ctx.save();
    for (let i = 0; i < catchEntries.length; i++) {
      const entry = catchEntries[i];
      // Distribute markers across the map using a deterministic pattern
      const gx = 0.25 + ((entry.timestamp * 0.000013 + i * 0.17) % 0.55);
      const gy = 0.2 + ((entry.timestamp * 0.000007 + i * 0.23) % 0.55);
      const { sx, sy } = worldToScreen(gx, gy, w, h, view);
      // Diamond shape
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7);
      ctx.lineTo(sx + 5, sy);
      ctx.lineTo(sx, sy + 7);
      ctx.lineTo(sx - 5, sy);
      ctx.closePath();
      ctx.fillStyle = "oklch(0.68 0.19 52 / 0.85)";
      ctx.fill();
      ctx.strokeStyle = "oklch(0.80 0.22 52)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // Vessel
    const { sx: vsx, sy: vsy } = worldToScreen(vesselGX, vesselGY, w, h, view);
    drawVessel(ctx, vsx, vsy, position.heading, pulseRef.current);

    // Compass rose (bottom-left)
    drawCompassRose(ctx, 60, h - 72, 38, position.heading);

    // Scale bar
    ctx.save();
    ctx.fillStyle = "oklch(0.65 0 0 / 0.75)";
    ctx.font = "9px 'Geist Mono', monospace";
    ctx.fillText("0.5 nm", w - 76, h - 10);
    ctx.strokeStyle = "oklch(0.65 0 0 / 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w - 76, h - 18);
    ctx.lineTo(w - 12, h - 18);
    ctx.stroke();
    ctx.restore();

    // Coordinates watermark
    ctx.save();
    ctx.fillStyle = "oklch(0.52 0.05 240 / 0.65)";
    ctx.font = "10px 'Geist Mono', monospace";
    ctx.fillText(
      `${position.lat.toFixed(4)}°N  ${Math.abs(position.lon).toFixed(4)}°W`,
      12,
      h - 10,
    );
    ctx.restore();
  }, [activeOverlays, navLog, position, view, vesselGX, vesselGY]);

  // Animate pulse ring on vessel
  useEffect(() => {
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      pulseRef.current = (pulseRef.current + dt * 0.6) % 1;
      draw();
      animFrameRef.current = requestAnimationFrame(tick);
    };
    animFrameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [draw]);

  // ResizeObserver keeps canvas pixel-perfect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      draw();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [draw]);

  // ─── Pan (mouse drag) ──────────────────────────────────────────────────────
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startPanX: view.panX,
        startPanY: view.panY,
      };
    },
    [view.panX, view.panY],
  );

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setView((v) => ({
      ...v,
      panX: dragRef.current!.startPanX + dx,
      panY: dragRef.current!.startPanY + dy,
    }));
  }, []);

  const handleMouseUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  // ─── Zoom (scroll wheel) ──────────────────────────────────────────────────
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    setView((v) => ({
      ...v,
      zoom: Math.max(0.5, Math.min(6, v.zoom * factor)),
    }));
  }, []);

  return (
    <div
      className="relative flex-1 h-full bg-background overflow-hidden"
      data-ocid="map-pane"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
        style={{ imageRendering: "pixelated" }}
        aria-label="Bathymetry chart"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />

      {/* Map identity strip */}
      <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
        <Badge
          variant="outline"
          className="font-mono text-xs tracking-widest border-primary/40 text-primary bg-background/80 backdrop-blur-sm"
        >
          LUNAR-CAJUN PLOTTER
        </Badge>
        <Badge
          variant="outline"
          className="font-mono text-xs tracking-widest border-accent/40 text-accent bg-background/80 backdrop-blur-sm"
        >
          {position.heading.toFixed(1)}° HDG
        </Badge>
        <Badge
          variant="outline"
          className="font-mono text-xs tracking-widest border-border/40 text-muted-foreground bg-background/80 backdrop-blur-sm"
        >
          ×{view.zoom.toFixed(1)}
        </Badge>
      </div>

      {/* Overlay toggles */}
      <div
        className="absolute top-3 right-3 flex flex-col gap-1"
        data-ocid="overlay-toggles"
      >
        {ALL_OVERLAYS.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onToggleOverlay(o)}
            data-ocid={`overlay-toggle-${o}`}
            className={[
              "px-2.5 py-1 rounded text-xs font-mono tracking-widest border transition-smooth",
              "bg-background/80 backdrop-blur-sm select-none",
              activeOverlays.has(o)
                ? "border-primary/60 text-primary"
                : "border-border/40 text-muted-foreground hover:border-border hover:text-foreground",
            ].join(" ")}
          >
            {activeOverlays.has(o) ? "▪" : "▫"} {OVERLAY_LABELS[o]}
          </button>
        ))}
        {/* Reset pan/zoom */}
        <button
          type="button"
          onClick={() => setView({ panX: 0, panY: 0, zoom: 1 })}
          data-ocid="map-reset-view"
          className="px-2.5 py-1 rounded text-xs font-mono tracking-widest border transition-smooth border-border/40 text-muted-foreground hover:border-border hover:text-foreground bg-background/80 backdrop-blur-sm mt-1"
        >
          ⊕ RESET
        </button>
      </div>

      {/* Depth sounding readout — updates every 100ms */}
      <div
        className="absolute bottom-14 right-3 font-mono text-right"
        data-ocid="depth-readout"
      >
        <div className="text-muted-foreground text-xs tracking-widest mb-0.5">
          DEPTH SOUNDING
        </div>
        <div className="text-foreground text-3xl font-bold leading-none tabular-nums">
          {soundedDepth.toFixed(1)}
          <span className="text-muted-foreground text-sm ml-1">ft</span>
        </div>
        <div className="text-muted-foreground text-xs mt-0.5 tabular-nums">
          {telemetry.waterTemp.toFixed(1)}°F · {telemetry.salinity.toFixed(1)}{" "}
          PSU
        </div>
      </div>

      {/* Hotkey hint bar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-background/75 backdrop-blur-sm border border-border/40 rounded px-4 py-1.5">
        <span className="font-mono text-xs text-muted-foreground tracking-widest">
          QUICK LOG
        </span>
        {(["SPACE", "F1", "F2", "F3", "F4"] as const).map((k) => (
          <kbd
            key={k}
            className="font-mono text-xs bg-muted/60 border border-border/60 text-accent rounded px-1.5 py-0.5 tracking-widest"
          >
            {k}
          </kbd>
        ))}
      </div>
    </div>
  );
}
