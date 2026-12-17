import test from "node:test";
import assert from "node:assert/strict";
import { quality } from "../src/quality.ts";

test("auto adapts only during motion and waits for sustained recovery", () => {
  const q = quality();
  assert.equal(q.scale("Auto", false), 0.75);
  assert.equal(q.scale("Auto", true), 0.5);
  q.sample(23);
  assert.equal(q.scale("Auto", true), 0.375);
  q.sample(28);
  q.sample(25);
  q.sample(30);
  q.sample(30);
  assert.equal(q.scale("Auto", true), 0.375);
  q.sample(29);
  assert.equal(q.scale("Auto", true), 0.5);
  for (let i = 0; i < 10; i++) q.sample(30);
  assert.equal(q.scale("Auto", true), 0.5);
  q.sample(10);
  assert.equal(q.scale("Auto", false), 0.75);
});
test("manual modes keep a fixed scale", () => {
  const q = quality();
  for (const [mode, scale] of Object.entries({
    High: 0.75,
    Balanced: 0.6,
    Performance: 0.5,
    Low: 0.375,
  })) {
    q.sample(14);
    assert.equal(q.scale(mode, true), scale);
    assert.equal(q.scale(mode, false), scale);
  }
});
