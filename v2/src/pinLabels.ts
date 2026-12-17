import { inSpringfieldArea, type Partner } from "./data";

type Box = { x: number; y: number; width: number; height: number };
export type Pin = { x: number; y: number; items: Partner[]; label?: Box };
const measure = document.createElement("canvas").getContext("2d")!;

export function overlaps(a: Box, b: Box) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

// Lay out the busiest clusters first. The pin stays fixed at its coordinates.
export function placeNames(pins: Pin[], unit: number, focused: boolean) {
  const box = (x: number, y: number, width: number, height: number) => ({
    x,
    y,
    width,
    height,
  });
  const blocks = [
    box(0, 0, 28 * unit, (focused ? 23 : 9) * unit),
    box(innerWidth - 8 * unit, innerHeight - 18 * unit, 8 * unit, 18 * unit),
    ...pins.map((p) => box(p.x - 2 * unit, p.y - 2 * unit, 4 * unit, 4 * unit)),
  ];
  measure.font = "600 " + 1.48 * unit + "px CH";
  const ordered = pins
    .filter((p) => p.items.every(inSpringfieldArea))
    .sort((a, b) => b.items.length - a.items.length);
  for (const p of ordered) {
    const width = Math.ceil(
      Math.max(...p.items.map((m) => measure.measureText(m.name).width)) +
        2.2 * unit,
    );
    const height = p.items.length * 3.25 * unit;
    const right = p.x + 2.55 * unit,
      left = p.x - 2.55 * unit - width;
    const sides = p.x < innerWidth / 2 ? [left, right] : [right, left];
    // Allow a longer leader when neighboring pins crowd a shared label.
    if (p.items.length > 1) sides.push(left - 6 * unit, right + 6 * unit);
    const bottom = innerHeight - 6.7 * unit - height;
    const top = Math.max(unit, Math.min(bottom, p.y - height / 2));
    search: for (let step = 0; step < 36; step++) {
      const y = top + Math.ceil(step / 2) * (step % 2 ? 1 : -1) * unit;
      if (y < unit || y > bottom) continue;
      for (const x of sides) {
        if (x < unit || x + width > innerWidth - unit) continue;
        const candidate = box(x, y, width, height);
        if (blocks.some((b) => overlaps(b, candidate))) continue;
        p.label = candidate;
        blocks.push(
          box(
            x - 0.35 * unit,
            y - 0.35 * unit,
            width + 0.7 * unit,
            height + 0.7 * unit,
          ),
        );
        break search;
      }
    }
  }
}
