import { useEffect, useRef } from "react";
// radial-atlas (kvnloo/radial-atlas@3e9ba23) used as shipped: no patches, only its public createAtlas/organise/setLit/flyToIds API.
// @ts-expect-error untyped ES module
import { createAtlas } from "atlas-engine/render/atlas";
// @ts-expect-error untyped ES module
import { organise, leafOrder } from "atlas-engine/core/adapter";
import { neighbourhood, type AtlasInput, type Link } from "./model";

export interface AtlasApi { setLit(ids: string[] | null): void; setCrossLinks(l: unknown[] | null): void; flyToIds(ids: string[], ms?: number): void; fitAll(ms?: number): void; destroy(): void; labels?: unknown }
interface Node { level: number; t?: { id: string }; id: string }

export function AtlasPane({ input, links, selected, onSelect, onReady }: {
  input: AtlasInput; links: Link[]; selected: string | null; onSelect: (id: string | null) => void; onReady?: (a: AtlasApi) => void;
}) {
  const cv = useRef<HTMLCanvasElement>(null), api = useRef<AtlasApi | null>(null);
  const cb = useRef({ onSelect }); cb.current = { onSelect };
  const AD = useRef({ groups: input.groups, levels: ["Group", "Sub-group", "Group", "Node"], title: "Physics" });

  useEffect(() => {
    const canvas = cv.current!;
    const A: AtlasApi = createAtlas({
      canvas, title: "Physics", caps: false, levels: AD.current.levels, guardLabels: true,
      leafOrder: leafOrder({ radius: () => null }),
      region: () => ({ x: 0, y: 0, w: canvas.clientWidth, h: canvas.clientHeight }),
      onTap: (n: Node | null) => cb.current.onSelect(n && n.level === 4 && n.t ? n.t.id : null),
    });
    api.current = A; onReady?.(A);
    return () => { A.destroy(); api.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const A = api.current; if (!A) return;
    AD.current.groups = input.groups;
    const org = organise(AD.current, "path", input.items);
    (A as unknown as { setTracks(i: unknown[], o: unknown): void }).setTracks(input.items, org);
    A.fitAll(1);
  }, [input]);

  useEffect(() => {
    const A = api.current; if (!A) return;
    if (!selected || !input.items.some((i) => i.id === selected)) { A.setLit(null); A.setCrossLinks(null); A.fitAll(650); return; }
    const near = neighbourhood(selected, links);
    A.setLit(near);
    A.setCrossLinks(links.filter((l) => l.from === selected || l.to === selected).map((l) => ({ from: l.from, to: l.to, alpha: 0.85, w: 1.8 })));
    A.flyToIds(near, 750);
  }, [selected, input, links]);

  return <canvas ref={cv} className="pcc-canvas" data-testid="atlas-canvas" aria-label="Physics experiment radial atlas" />;
}
