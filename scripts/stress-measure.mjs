// P1 falsification experiment: measures live-drag frame pacing and undo
// cost for a given document loaded into the running dev app.
// Usage: node scripts/stress-measure.mjs <doc.json|fixture> <label>
// Needs the dev server on :5199 (tests' port). Prints one JSON line.
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE = "http://localhost:5199";
const arg = process.argv[2] ?? "fixture";
const label = process.argv[3] ?? arg;

const docJson = arg === "fixture" ? null : readFileSync(arg, "utf8");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

if (docJson) {
  await page.goto(BASE);
  await page.evaluate((raw) => localStorage.setItem("design-studio-doc-v1", raw), docJson);
}
await page.goto(BASE + "/");
await page.locator(".canvas-statusbar").waitFor({ timeout: 15000 });
await page.waitForTimeout(1200); // fonts + first relayout settle

const nodes = await page.locator(".canvas-node").count();

// --- live drag frame pacing -------------------------------------------------
// Real mouse drag over ~1.2s while a rAF sampler records frame deltas.
await page.evaluate(() => {
  window.__frames = [];
  const loop = (t) => {
    window.__frames.push(t);
    if (window.__frames.length < 400) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});

const target =
  arg === "fixture"
    ? page.locator(".canvas-node > span").filter({ hasText: /AGENT-FIRST SPEC CONSOLE/ }).first()
    : page.locator(".canvas-node > span").filter({ hasText: /카드 0-0/ }).first();
const box = await target.boundingBox();
if (!box) throw new Error("drag target not found");
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;
await page.mouse.move(cx, cy);
await page.mouse.down();
for (let i = 1; i <= 24; i += 1) {
  await page.mouse.move(cx + i * 6, cy + Math.sin(i) * 8);
  await page.waitForTimeout(40);
}
await page.mouse.up();
await page.waitForTimeout(600);

const frames = await page.evaluate(() => window.__frames ?? []);
const deltas = [];
for (let i = 1; i < frames.length; i += 1) deltas.push(frames[i] - frames[i - 1]);
deltas.sort((a, b) => a - b);
const med = deltas[Math.floor(deltas.length / 2)] ?? 0;
const p95 = deltas[Math.floor(deltas.length * 0.95)] ?? 0;

// --- undo cost --------------------------------------------------------------
// Sample frames around a single ⌘Z (drag committed one undoable move).
await page.evaluate(() => {
  window.__undoFrames = [];
  const t0 = performance.now();
  const loop = (t) => {
    window.__undoFrames.push(t - t0);
    if (window.__undoFrames.length < 120) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});
await page.waitForTimeout(150);
await page.keyboard.press("ControlOrMeta+z");
await page.waitForTimeout(900);
const undoFrames = await page.evaluate(() => window.__undoFrames ?? []);
const undoGap = (() => {
  let worst = 0;
  for (let i = 1; i < undoFrames.length; i += 1) worst = Math.max(worst, undoFrames[i] - undoFrames[i - 1]);
  return worst;
})();

const heap = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
const docBytes = await page.evaluate(() => (localStorage.getItem("design-studio-doc-v1") ?? "").length);

console.log(
  JSON.stringify({ label, nodes, frames: frames.length, medianFrameMs: Math.round(med * 10) / 10, p95FrameMs: Math.round(p95 * 10) / 10, worstUndoGapMs: Math.round(undoGap * 10) / 10, heapMB: heap ? Math.round(heap / 1048576) : null, docKB: Math.round(docBytes / 1024) })
);
await browser.close();
