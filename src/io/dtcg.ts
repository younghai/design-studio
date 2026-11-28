import type { Document, VariableCollection } from "../model/types";

/**
 * W3C Design Tokens (DTCG) interchange.
 *
 * A collection maps to a top-level group; a variable path ("bg.canvas")
 * maps to nested groups ("bg" -> "canvas"). Leaf values carry the ACTIVE
 * mode as $value and both modes under a $extensions block so a round-trip
 * through this tool keeps light/dark, while other tools (Penpot, Figma
 * plugins, Style Dictionary) read the standard $value.
 */

function sanitize(part: string): string {
  return part.replace(/[^a-zA-Z0-9-_]/g, "-") || "token";
}

function setLeaf(root: Record<string, unknown>, parts: string[], leaf: Record<string, unknown>): void {
  let node = root;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = sanitize(parts[i]);
    if (!node[key] || typeof node[key] !== "object" || (node[key] as Record<string, unknown>).$value !== undefined) {
      node[key] = {};
    }
    node = node[key] as Record<string, unknown>;
  }
  node[sanitize(parts[parts.length - 1])] = leaf;
}

export function exportDtcg(doc: Document): string {
  const tree: Record<string, unknown> = {};
  for (const c of doc.collections) {
    for (const [path, v] of Object.entries(c.variables)) {
      const parts = [c.name, ...path.split(".")];
      setLeaf(tree, parts, {
        $type: "color",
        $value: doc.mode === "light" ? v.light : v.dark,
        $extensions: { "com.design-studio": { modes: { light: v.light, dark: v.dark } } },
      });
    }
  }
  const out = { $schema: "https://tr.designtokens.org/format/", ...tree };
  return JSON.stringify(out, null, 2);
}

export function downloadDtcg(doc: Document): void {
  const blob = new Blob([exportDtcg(doc)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "design-tokens.json";
  a.click();
  URL.revokeObjectURL(url);
}

interface Leaf {
  $type?: unknown;
  $value?: unknown;
  $extensions?: unknown;
}

function modesOf(leaf: Leaf): { light: string; dark: string } | null {
  const ext = leaf.$extensions as Record<string, unknown> | undefined;
  const ours = ext?.["com.design-studio"] as { modes?: { light?: string; dark?: string } } | undefined;
  if (ours?.modes?.light && ours.modes.dark) return { light: ours.modes.light, dark: ours.modes.dark };
  return null;
}

export function parseDtcg(input: unknown): { ok: true; collections: VariableCollection[] } | { ok: false; error: string } {
  if (typeof input !== "object" || input === null) return { ok: false, error: "토큰 파일이 JSON 객체가 아닙니다" };
  const byName = new Map<string, VariableCollection>();
  const fail = (msg: string) => ({ ok: false as const, error: msg });

  function walk(node: Record<string, unknown>, parts: string[]): { ok?: false; error?: string } | undefined {
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith("$")) continue;
      if (typeof value !== "object" || value === null) continue;
      const rec = value as Record<string, unknown>;
      const nextParts = [...parts, key];
      if (rec.$value !== undefined) {
        if (rec.$type !== undefined && rec.$type !== "color") continue; // ignore non-color tokens
        const raw = rec.$value;
        if (typeof raw !== "string") continue;
        if (nextParts.length < 2) return fail(`토큰 경로가 너무 짧습니다: ${nextParts.join(".")}`);
        const [collName, ...rest] = nextParts;
        const path = rest.join(".");
        const modes = modesOf(rec as Leaf) ?? { light: raw, dark: raw };
        let coll = byName.get(collName);
        if (!coll) {
          coll = { id: collName, name: collName, kind: "COLOR", variables: {} };
          byName.set(collName, coll);
        }
        coll.variables[path] = modes;
        continue;
      }
      const err = walk(rec, nextParts);
      if (err) return err;
    }
    return undefined;
  }

  const err = walk(input as Record<string, unknown>, []);
  if (err) return fail(err.error ?? "파싱 실패");
  if (byName.size === 0) return fail("색상 토큰($type: color)을 찾지 못했습니다");
  return { ok: true, collections: [...byName.values()] };
}

export async function readDtcgFile(file: File): Promise<VariableCollection[]> {
  const parsed: unknown = JSON.parse(await file.text());
  const result = parseDtcg(parsed);
  if (!result.ok) throw new Error(result.error);
  return result.collections;
}
