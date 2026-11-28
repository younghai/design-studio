// Generates schema-v2 stress documents for the P1 performance experiment.
// Usage: node scripts/stress-gen.mjs 1000 /tmp/stress-1000.json
// Structure: N pages, each page = header row + grid of cards; every card has
// a title text + 2 body texts — realistic fan-out, not a flat list.
import { writeFileSync } from "node:fs";

const target = Number(process.argv[2] ?? 1000);
const out = process.argv[3] ?? `/tmp/stress-${target}.json`;

let seq = 0;
const id = () => `s${++seq}`;

function text(name, str, size, weight, color) {
  return { id: id(), name, kind: "text", x: 0, y: 0, width: 0, height: 0, sizingW: "hug", sizingH: "hug", visible: true, devStatus: "design", text: { text: str, fontSize: size, fontWeight: weight, color, lineHeight: 1.3 }, style: { fills: [], effects: [] }, children: [] };
}

function card(row, col) {
  return {
    id: id(),
    name: `Card ${row}-${col}`,
    kind: "frame",
    x: 0, y: 0,
    width: 320, height: 140,
    sizingW: "fixed", sizingH: "fixed",
    visible: true,
    devStatus: "design",
    style: { fills: [{ type: "solid", color: "$easeui.bg.panel" }], stroke: "$easeui.border.subtle", strokeWidth: 1, radius: 12, opacity: 1, effects: [] },
    layout: { dir: "column", gap: 8, padding: [16, 16, 16, 16], align: "start", justify: "start" },
    children: [
      text("Title", `카드 ${row}-${col}`, 14, 600, "$easeui.text.primary"),
      text("Body1", "설명 텍스트 한 줄", 12, 400, "$easeui.text.secondary"),
      text("Body2", "보조 텍스트 한 줄", 12, 400, "$easeui.text.muted"),
    ],
  };
}

function page(index, cardsPerPage) {
  const rows = Math.ceil(cardsPerPage / 4);
  const gridChildren = [];
  for (let r = 0; r < rows; r += 1) {
    const rowKids = [];
    for (let c = 0; c < 4 && r * 4 + c < cardsPerPage; c += 1) rowKids.push(card(r, c));
    gridChildren.push({
      id: id(), name: `Row ${r}`, kind: "frame", x: 0, y: 0, width: 0, height: 0,
      sizingW: "hug", sizingH: "hug", visible: true, devStatus: "design",
      style: { fills: [], effects: [] },
      layout: { dir: "row", gap: 16, padding: [0, 0, 0, 0], align: "start", justify: "start" },
      children: rowKids,
    });
  }
  return {
    id: id(), name: `Screen ${index + 1}`, kind: "frame",
    x: index * 1600, y: 0, width: 1440, height: 900,
    sizingW: "fixed", sizingH: "fixed", visible: true, devStatus: "design",
    style: { fills: [{ type: "solid", color: "#101418" }], effects: [] },
    layout: { dir: "column", gap: 24, padding: [28, 32, 28, 32], align: "start", justify: "start" },
    children: [
      {
        id: id(), name: "Header", kind: "frame", x: 0, y: 0, width: 1376, height: 68,
        sizingW: "fixed", sizingH: "fixed", visible: true, devStatus: "design",
        style: { fills: [{ type: "solid", color: "$easeui.bg.panel" }], stroke: "$easeui.border.subtle", strokeWidth: 1, radius: 14, effects: [] },
        layout: { dir: "row", gap: 16, padding: [14, 20, 14, 20], align: "center", justify: "space-between" },
        children: [
          text("Brand", `스트레스 스크린 ${index + 1}`, 16, 700, "$easeui.text.primary"),
          text("Badge", "BENCHMARK", 10, 600, "$easeui.accent.blue"),
        ],
      },
      {
        id: id(), name: "Grid", kind: "frame", x: 0, y: 0, width: 1376, height: 700,
        sizingW: "fixed", sizingH: "fixed", visible: true, devStatus: "design",
        style: { fills: [], effects: [] },
        layout: { dir: "column", gap: 16, padding: [0, 0, 0, 0], align: "start", justify: "start" },
        children: gridChildren,
      },
    ],
  };
}

// card = 4 nodes; page overhead = 6 nodes (page, header, 2 texts, grid)
const pages = [];
let placed = 0;
while (placed < target) {
  const cards = Math.min(200, Math.ceil((target - placed) / 4));
  pages.push(page(pages.length, cards));
  placed += cards * 4 + 6;
}

const doc = {
  schemaVersion: 2,
  name: `Stress ${target}`,
  mode: "dark",
  collections: [],
  pages,
};

writeFileSync(out, JSON.stringify(doc));
console.log(`${out}: ${pages.length} pages, ${seq} nodes (target ${target})`);
