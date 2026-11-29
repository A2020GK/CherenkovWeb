import type { TelescopeLayout } from "../../api/types";

type Rgb = readonly [number, number, number];

/** Viridis — perceptually uniform, colorblind-safe, pleasant to look at. */
const VIRIDIS_STOPS: ReadonlyArray<readonly [number, Rgb]> = [
  [0.0, [68, 1, 84]],
  [0.1, [72, 36, 117]],
  [0.2, [65, 68, 135]],
  [0.3, [53, 95, 141]],
  [0.4, [42, 120, 142]],
  [0.5, [33, 145, 140]],
  [0.6, [34, 168, 132]],
  [0.7, [68, 191, 112]],
  [0.8, [122, 209, 81]],
  [0.9, [189, 223, 38]],
  [1.0, [253, 231, 37]],
];
const toHex = (value: number) =>
  Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, "0");

const interpolateColor = (t: number): string => {
  const clamped = Math.min(1, Math.max(0, t));

  let index = 0;
  while (
    index < VIRIDIS_STOPS.length - 2 &&
    clamped > VIRIDIS_STOPS[index + 1][0]
  ) {
    index += 1;
  }

  const [startT, startRgb] = VIRIDIS_STOPS[index];
  const [endT, endRgb] = VIRIDIS_STOPS[index + 1];
  const span = endT - startT;
  const local = span === 0 ? 0 : (clamped - startT) / span;

  const rgb = startRgb.map(
    (channel, channelIndex) =>
      channel + (endRgb[channelIndex] - channel) * local,
  );

  return `#${rgb.map(toHex).join("")}`;
};

const normalize = (
  value: number,
  min: number,
  max: number,
  mode: TelescopeLayout["heatmapMode"],
): number => {
  if (mode === "logarithmic") {
    const logValue = Math.log1p(Math.max(value, 0));
    const logMin = Math.log1p(Math.max(min, 0));
    const logMax = Math.log1p(Math.max(max, 0));
    return logMax === logMin ? 1 : (logValue - logMin) / (logMax - logMin);
  }

  return max === min ? 1 : (value - min) / (max - min);
};

/**
 * Maps per-pixel summary values to heatmap colors.
 * Returns `null` when there is nothing to draw (e.g. an all-zero event).
 */
export const buildHeatmapFills = (
  values: readonly number[],
  mode: TelescopeLayout["heatmapMode"],
): string[] | null => {
  if (!values.length) {
    return null;
  }

  const finiteValues = values.map((value) =>
    Number.isFinite(value) ? value : 0,
  );

  let min = Infinity;
  let max = -Infinity;

  for (const value of finiteValues) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }

  if (max <= 0) {
    return null;
  }

  return finiteValues.map((value) =>
    interpolateColor(normalize(value, min, max, mode)),
  );
};
