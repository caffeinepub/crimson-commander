# Design Brief

**Tone:** Industrial maritime precision. Submarine command center aesthetic—no decoration, every pixel serves tactical decision-making and rapid information scanning.

**Differentiation:** Split-pane architecture with full-screen bathymetry primary and focused telemetry sidebar. Clean SVG-style circular gauges, minimal radius (4px), dense data spacing, warm amber for hotkey/alert states.

## Palette

| Token | OKLCH | Usage |
|-------|-------|-------|
| background | 0.12 0 0 | Deep navy, page bg |
| foreground | 0.93 0 0 | Off-white, primary text |
| card | 0.18 0 0 | Lifted surfaces (sidebar, modals) |
| primary | 0.45 0.18 240 | Active states, primary CTAs |
| accent | 0.68 0.19 52 | Warm amber: hotkeys, warnings, catch logs |
| muted | 0.25 0 0 | Secondary text, inactive borders |
| destructive | 0.55 0.22 25 | Alarms, critical states |

## Typography

| Role | Font | Scale | Usage |
|------|------|-------|-------|
| Display | Geist Mono | 24–32px | Headings, vessel heading, bearing values |
| Body | DM Sans | 14–16px | Instrument labels, catch log rows, telemetry |
| Mono | Geist Mono | 12–14px | Timestamps, numeric values, sensor data |

## Structural Zones

| Zone | Background | Border | Spacing |
|------|------------|--------|---------|
| Map Area | background | none | 0 |
| Sidebar | card | border-primary (left) | 8px–12px density |
| Hotkey Modal | popover | ring (0.5px accent) | 16px padding |
| Catch Log | card | border-muted | 4px row height |

## Spacing & Rhythm

- **Sidebar**: 8px–12px horizontal padding, 6px vertical between instrument rows (density optimized for low-light scanning).
- **Map**: No padding; full bleed canvas.
- **Modal**: 16px padding, 32px gap between heading and form.

## Component Patterns

- **Gauge Indicators:** Circular progress, no fill, thin stroke (2px), accent-on-active, muted-when-inactive.
- **Button/Control:** 4px border-radius, 1px border-muted, hover: bg-primary/20, active: bg-accent, no shadow.
- **Table Rows:** No alternating backgrounds; light border-bottom at 0.5px, muted-foreground on secondary columns.
- **Catch Modal:** Center fixed, 360px wide, slide-in from center + hotkey-pulse glow (400ms), auto-dismiss after 3s or manual confirm.

## Motion

- **Hotkey Confirm:** hotkey-pulse (400ms) — scale 0.95→1, glow 0→fade. No bounce.
- **Gauge Animate:** gauge-sweep (600ms ease-out) — scaleY 0.9→1 on instrument render.
- **Modal:** 300ms ease-out slide-in, 200ms ease-in fade-out on dismiss.

## Constraints

- Minimal border-radius (4px max) to emphasize precision.
- No gradients, no glassmorphism, no decorative blur.
- Accent color used sparingly: hotkeys, active states, warnings only.
- Charts use 5-color palette (chart-1 through chart-5): amber, cyan, teal, gold, purple for log heatmaps/depth gradients.
- All colors OKLCH-only; no hex literals in components.

## Signature Detail

Warm amber accent provides instant tactical feedback for hotkey presses and catch events—reminiscent of marine chart illumination. The contrast between deep navy background and off-white foreground ensures legibility in wheelhouse red-light environments. Geist Mono display font echoes instrumentation precision.
