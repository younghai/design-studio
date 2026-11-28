import type { Document, StudioNode } from "./types";

export interface LintFix {
  id: string;
  name: string;
  field: "fill" | "stroke" | "textColor";
  raw: string;
  alias: string;
}

// value(lowercased) -> alias for the document's active mode. First
// collection wins on collisions.
function aliasIndex(doc: Document): Map<string, string> {
  const map = new Map<string, string>();
  const value = doc.mode === "light" ? "light" : "dark";
  for (const c of doc.collections) {
    for (const [path, v] of Object.entries(c.variables)) {
      const key = (value === "light" ? v.light : v.dark).toLowerCase();
      if (!map.has(key)) map.set(key, `$${c.name}.${path}`);
    }
  }
  return map;
}

function isAlias(v: string | undefined): boolean {
  return typeof v === "string" && v.startsWith("$");
}

/** Check-designs lint: hardcoded colors that equal a variable value. */
export function lintHardcodedColors(doc: Document): LintFix[] {
  const index = aliasIndex(doc);
  const out: LintFix[] = [];
  function push(id: string, name: string, field: LintFix["field"], raw: string | undefined): void {
    if (!raw || isAlias(raw)) return;
    const alias = index.get(raw.toLowerCase());
    if (alias) out.push({ id, name, field, raw, alias });
  }
  function walk(n: StudioNode): void {
    for (const p of n.style.fills) {
      if (p.type === "solid") push(n.id, n.name, "fill", p.color);
    }
    push(n.id, n.name, "stroke", n.style.stroke);
    push(n.id, n.name, "textColor", n.text?.color);
    n.children.forEach(walk);
  }
  doc.pages.forEach(walk);
  return out;
}

/** Pure node transform used by the store's lint-fix-colors action. */
export function applyLintFix(node: StudioNode, fix: LintFix): StudioNode {
  const same = (v: string): boolean => v.toLowerCase() === fix.raw.toLowerCase();
  if (fix.field === "fill") {
    return { ...node, style: { ...node.style, fills: node.style.fills.map((p) => (p.type === "solid" && same(p.color) ? { ...p, color: fix.alias } : p)) } };
  }
  if (fix.field === "stroke" && node.style.stroke && same(node.style.stroke)) {
    return { ...node, style: { ...node.style, stroke: fix.alias } };
  }
  if (fix.field === "textColor" && node.text?.color && same(node.text.color)) {
    return { ...node, text: { ...node.text, color: fix.alias } };
  }
  return node;
}
