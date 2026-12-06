import { restore, serialize, type Board } from "@kvnloo/canvas-wm";
import { SEEDS } from "./seeds";

/**
 * Where a board lives. Served by `bin/ripple-review`: the session's `data/boards/<id>.json` (token-guarded, so a
 * board is private by default). Anywhere else (vite preview, tests): localStorage. Both hold the canonical JSON
 * of `serialize`, so reload gives back the exact bytes.
 */
export interface Store {
  kind: "server" | "local";
  load(id: string): Promise<Board | null>;
  save(b: Board): Promise<void>;
  list(): Promise<{ id: string; name: string }[]>;
  remove(id: string): Promise<void>;
}

const writeHeaders = { "content-type": "application/json", "x-ripple": "1" };
const key = (id: string) => `ripple.desk.board.${id}`;

export const localStore: Store = {
  kind: "local",
  async load(id) {
    try { const t = localStorage.getItem(key(id)); return t ? restore(t) : null; } catch { return null; }
  },
  async save(b) { try { localStorage.setItem(key(b.id), serialize(b)); } catch { /* private mode: nothing to do */ } },
  async remove(id) { try { localStorage.removeItem(key(id)); } catch { /* ignore */ } },
  async list() {
    const out: { id: string; name: string }[] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        if (k.startsWith("ripple.desk.board.")) out.push({ id: k.slice(18), name: restore(localStorage.getItem(k)!).name });
      }
    } catch { /* ignore */ }
    return out;
  },
};

export const serverStore: Store = {
  kind: "server",
  async load(id) {
    const r = await fetch(`/api/boards/${encodeURIComponent(id)}`);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`board ${id}: HTTP ${r.status}`);
    return restore(await r.text());
  },
  async save(b) {
    const r = await fetch(`/api/boards/${encodeURIComponent(b.id)}`, { method: "PUT", headers: writeHeaders, body: serialize(b) });
    if (!r.ok) throw new Error(`save ${b.id}: HTTP ${r.status}`);
  },
  async remove(id) {
    const r = await fetch(`/api/boards/${encodeURIComponent(id)}`, { method: "DELETE", headers: writeHeaders });
    if (!r.ok) throw new Error(`delete ${id}: HTTP ${r.status}`);
  },
  async list() {
    const r = await fetch("/api/boards");
    return r.ok ? ((await r.json()) as { id: string; name: string }[]) : [];
  },
};

/** The server answers /api/boards as JSON; any other host (static preview) answers HTML or 404. */
export async function pickStore(): Promise<Store> {
  try {
    const r = await fetch("/api/boards");
    if (r.ok && (r.headers.get("content-type") ?? "").includes("json")) return serverStore;
  } catch { /* offline */ }
  return localStore;
}

/**
 * `columns` gives each column weight x half the frame, so three unweighted columns run 1.5 frames wide and the third
 * sits off-screen. A columns workspace with no weights at all gets 2/n each, so the strip fills its frame exactly.
 * Weights the user set are kept.
 */
export function fitColumns(b: Board): Board {
  let changed = false;
  const workspaces = b.workspaces.map((w) => {
    if (w.layout !== "columns" || w.order.length === 0 || w.order.some((id) => w.weights[id] !== undefined)) return w;
    changed = true;
    return { ...w, weights: Object.fromEntries(w.order.map((id) => [id, 2 / w.order.length])) };
  });
  return changed ? { ...b, workspaces } : b;
}

/** The saved board, or a fresh seed for a known id (saved at once, so the next open is the same board). */
export async function openBoard(store: Store, id: string): Promise<Board> {
  const saved = await store.load(id);
  if (saved) return fitColumns(saved);
  const seed = SEEDS[id];
  if (!seed) throw new Error(`no board "${id}"`);
  const b = seed();
  await store.save(b);
  return b;
}
