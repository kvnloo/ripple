/** Pure helpers for AtlasPane (kept engine-free so vitest can import them in node). */
export interface HubNode { level: number; t?: { id: string }; id: string; children?: HubNode[] }

/** Engine node ids under a hub (lane / layer / group), leaves only. */
export const subtreeIds = (n: HubNode, out: string[] = []): string[] => { if (!n.children?.length) out.push(n.id); else n.children.forEach((c) => subtreeIds(c, out)); return out; };

/** Free canvas region once a drawer is open: right 380px on desktop, bottom 52% on phones (mirrors physics.css). */
export const freeRegion = (w: number, h: number, drawer: boolean) => !drawer ? { x: 0, y: 0, w, h } : w <= 760 ? { x: 0, y: 0, w, h: Math.round(h * 0.48) } : { x: 0, y: 0, w: Math.max(200, w - 380), h };

/** One colour per relation kind so a thread's meaning is readable before any leaf is tapped (the engine draws threads unlabelled). */
export const RELATION_COLOR = (r: string): string => { const k = [...r].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return ["#d7b986", "#9fc5b8", "#c98f86", "#a8a3d6", "#d9c27a", "#86b3d1"][k % 6]!; };
