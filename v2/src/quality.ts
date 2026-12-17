export const scales = {
  High: 0.75,
  Balanced: 0.6,
  Performance: 0.5,
  Low: 0.375,
};
export type Setting = "Auto" | keyof typeof scales;
export function quality() {
  let low = false,
    healthy = 0;
  return {
    sample(fps: number) {
      healthy = fps >= 28 ? healthy + 1 : 0;
      if (fps < 24) low = true;
      if (healthy >= 3) low = false;
    },
    scale(setting: Setting, moving: boolean) {
      if (setting !== "Auto") return scales[setting];
      return !moving ? scales.High : low ? scales.Low : scales.Performance;
    },
  };
}
