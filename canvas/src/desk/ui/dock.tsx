import { ERAS, fmt, SPEEDS, useDemo, type DemoBus, type DemoCmd, type DemoState } from "../demo";
import { Button, Chip, IconButton, Menu, Segmented } from "./kit";

/**
 * The demo dock: one control surface that drives every live prototype in lockstep (ripple.demo/v1).
 * Fixed footprints: Play/Pause is the same width in both states; the speed segments never reflow.
 * Phones keep play + speed in view and fold era / unlock / reset into one menu.
 */
export function DemoDock({ bus, ids }: { bus: DemoBus; ids: string[] }) {
  const { states } = useDemo(bus);
  const live = ids.filter((i) => states.has(i));
  const playing = live.length > 0 && live.every((i) => states.get(i)!.playing);
  const speed = (states.get(live[0] ?? "")?.speed ?? 5) as number;
  const era = states.get(live[0] ?? "")?.era ?? 0;
  const eras = states.get(live[0] ?? "")?.eras ?? [...ERAS];
  const send = (cmd: DemoCmd, value?: number) => { bus.send(cmd, value, ids); };
  return (
    <div className="dk-dock" data-chrome data-testid="demo-strip" role="toolbar" aria-label="Demo controls">
      <Button tone="primary" width={116} data-testid="demo-play" icon={playing ? "❚❚" : "▶"} onClick={() => send(playing ? "pause" : "play")}>{playing ? "Pause" : "Play"}</Button>
      <Segmented label="Speed" value={speed} onChange={(s) => send("speed", s)} options={SPEEDS.map((s) => ({ id: s as number, label: `${s}×`, testid: `demo-speed-${s}` }))} />
      <span className="dk-dock-wide">
        <Menu label="Jump to era" dir="up" testid="demo-era" width={132} head="Jump every game to" trigger={<>Era · {eras[era] ?? ERAS[era]}</>} items={eras.map((n, i) => ({ id: i, label: n, hint: i + 1, active: i === era }))} onPick={(i) => send("era", i)} />
        <Button data-testid="demo-unlock" onClick={() => send("unlock")}>Unlock</Button>
        <Button tone="ghost" data-testid="demo-reset" onClick={() => send("reset")}>Reset</Button>
      </span>
      <span className="dk-dock-more">
        <Menu label="More" dir="up" align="end" trigger="More" width={84} items={[
          ...eras.map((n, i) => ({ id: `e${i}`, label: `Jump to ${n}`, hint: i + 1, active: i === era })),
          { id: "unlock", label: "Trigger unlock" }, { id: "reset", label: "Reset all" },
        ]} onPick={(id) => { const s = String(id); if (s === "unlock") send("unlock"); else if (s === "reset") send("reset"); else send("era", Number(s.slice(1))); }} />
      </span>
    </div>
  );
}

/** The live readout of one game, shown inside its own title bar so each number sits next to what it measures. */
export function WinTelemetry({ s }: { s?: DemoState }) {
  if (!s) return <Chip tone="idle">waiting…</Chip>;
  return <Chip tone={s.playing ? "live" : "idle"}>{s.playing ? "▶" : "❚❚"} {s.eras?.[s.era] ?? ERAS[s.era]} · ${fmt(s.cash)}</Chip>;
}

export { IconButton };
