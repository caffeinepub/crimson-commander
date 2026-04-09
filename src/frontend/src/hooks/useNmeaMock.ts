import { usePlotterStore } from "@/store/plotterStore";
import { useEffect, useRef } from "react";

// Realistic NMEA mock — values drift within plausible marine ranges
function driftValue(
  current: number,
  min: number,
  max: number,
  step: number,
): number {
  const delta = (Math.random() - 0.5) * 2 * step;
  return Math.min(max, Math.max(min, +(current + delta).toFixed(2)));
}

function driftHeading(current: number, step: number): number {
  let next = current + (Math.random() - 0.5) * 2 * step;
  if (next < 0) next += 360;
  if (next >= 360) next -= 360;
  return +next.toFixed(1);
}

export function useNmeaMock(enabled = true) {
  const setTelemetry = usePlotterStore((s) => s.setTelemetry);
  const setVesselPosition = usePlotterStore((s) => s.setVesselPosition);
  const telemetry = usePlotterStore((s) => s.currentTelemetry);
  const position = usePlotterStore((s) => s.vesselPosition);

  // Keep mutable refs so interval closure always has latest values
  const telRef = useRef(telemetry);
  const posRef = useRef(position);

  useEffect(() => {
    telRef.current = telemetry;
  }, [telemetry]);
  useEffect(() => {
    posRef.current = position;
  }, [position]);

  useEffect(() => {
    if (!enabled) return;

    const interval = setInterval(() => {
      const t = telRef.current;
      const p = posRef.current;
      const newHeading = driftHeading(t.heading, 2.5);
      const newSpeed = driftValue(t.speed, 0, 25, 0.3);

      setTelemetry({
        waterTemp: driftValue(t.waterTemp, 60, 90, 0.2),
        salinity: driftValue(t.salinity, 15, 38, 0.1),
        engineLoad: driftValue(t.engineLoad, 10, 95, 2),
        speed: newSpeed,
        heading: newHeading,
        depth: driftValue(t.depth, 4, 120, 0.5),
      });

      // Drift GPS position slightly based on speed/heading
      const rad = (newHeading * Math.PI) / 180;
      const knots2deg = (newSpeed * (1 / 60)) / 1000; // rough approximation
      setVesselPosition({
        lat: +(p.lat + Math.cos(rad) * knots2deg * 0.01).toFixed(6),
        lon: +(p.lon + Math.sin(rad) * knots2deg * 0.01).toFixed(6),
        heading: newHeading,
        speed: newSpeed,
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [enabled, setTelemetry, setVesselPosition]);
}
