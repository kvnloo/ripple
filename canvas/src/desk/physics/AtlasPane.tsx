import { useEffect, useRef, useState } from "react";
import type { PccLens } from "./lens-entry";
import { sharedNeighbours } from "./lens-adapter";
import type { AtlasInput, Item, Layer, Link } from "./model";

/**
 * The Atlas lens: radial-atlas's createAtlasApp (command menu, Radial/Tree/Wall, metro card, Search, Similar with why,
 * Portfolio, Dissect, spring bottom sheet) runs in a same-origin frame (atlas-lens.html) because the engine shell owns
 * html/body. The frame is lazy: nothing of the engine loads until the Atlas tab is opened.
 */
export interface AtlasApi { setLit(ids: string[] | null): void; setCrossLinks(l: unknown[] | null): void; flyToIds(ids: string[], ms?: number): void; fitAll(ms?: number): void; destroy(): void; layout(): string; setLayout(m: string): void; shared(ids: string[]): string[] }

const lensOf = (f: HTMLIFrameElement | null) => (f?.contentWindow as (Window & { __pccLens?: PccLens }) | null)?.__pccLens ?? null;

export function AtlasPane({ input, all, links, layer, askEndpoint, selected, onSelect, onReady }: {
  input: AtlasInput; all: Item[]; links: Link[]; layer: Layer; askEndpoint?: string | null; selected: string | null; onSelect: (id: string | null) => void; onReady?: (a: AtlasApi) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const cb = useRef({ onSelect, selected }); cb.current = { onSelect, selected };

  // (re)build the atlas whenever the data set changes (layer / lane / stage / bottleneck filters)
  useEffect(() => {
    if (!loaded) return;
    const lens = lensOf(frame.current); if (!lens) return;
    void lens.mount({ input, all, links, layer, askEndpoint, sel: cb.current.selected, onSelect: (id) => cb.current.onSelect(id) });
  }, [loaded, input, all, links, layer, askEndpoint]);

  // PCC -> atlas selection (voice "focus VQCC", Follow, neighbour jumps)
  useEffect(() => { if (loaded) lensOf(frame.current)?.select(selected); }, [loaded, selected]);

  useEffect(() => {
    if (!loaded || !onReady) return;
    const eng = () => lensOf(frame.current)?.api() ?? null;
    onReady({
      setLit: (i) => eng()?.A.setLit(i), setCrossLinks: (l) => eng()?.A.setCrossLinks(l), flyToIds: (i, ms) => eng()?.A.flyToIds(i, ms), fitAll: (ms) => eng()?.A.fitAll(ms),
      destroy: () => lensOf(frame.current)?.destroy(), layout: () => eng()?.state.layout ?? "radial", setLayout: (m) => eng()?.setLayout(m), shared: (ids) => sharedNeighbours(ids, links),
    });
  }, [loaded, onReady, links]);

  useEffect(() => () => lensOf(frame.current)?.destroy(), []);

  return <iframe ref={frame} className="pcc-canvas pcc-lens" data-testid="atlas-lens" title="Physics experiment radial atlas" src={`${import.meta.env.BASE_URL}atlas-lens.html`} onLoad={() => {
    const ready = () => setLoaded(true);
    if (lensOf(frame.current)) ready(); else frame.current?.contentWindow?.addEventListener("pcc-lens-ready", ready, { once: true });
  }} />;
}
