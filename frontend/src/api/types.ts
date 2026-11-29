export interface Telescope {
  name: string;
  displayName: string;
}

export interface TelescopeLayout {
  boards: number | null;
  pixelGroups: PixelGroup[] | null;
  pixels: Pixel[] | null;
  channels: Channel[] | null;

  pixelSize: number;
  pixelGroupSize: number | null;
  pixelShape: "circle" | "hexagon" | "square";
  heatmapMode: "linear" | "logarithmic";
}

export type Channel = string;

export interface PixelGroup {
  name: string;
  x: number | null;
  y: number | null;
  board: number | null;
}

export interface Pixel {
  name: string;
  x: number;
  y: number;
  board: number | null;
  group: number | null;
}

export interface Event {
  name: string;
  timestamp: number;
}

export type EventSummary = number[];
export type EventWaveform = number[][];
export type EventData = number[][][];
