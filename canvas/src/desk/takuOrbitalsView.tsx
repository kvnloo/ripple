import { useEffect, useRef, useState } from "react";
import { mountLanesPanel, type MountedLanesPanel } from "./vendor/orbitals/orbitals.js";
import {
  ORB_FAMILIES,
  TAKU_ORBITALS_BEATS,
  takuOrbitalsBus,
  takuOrbitalsScenario,
  takuThemeForOrb,
  type OrbFamily,
} from "./takuOrbitals";

/**
 * Live React component mounting real `@kvnloo/orbitals` `mountLanesPanel` (board v2, responsive wide/phone)
 * with interactive Orb Family switcher, Play/Pause/Scrub timeline controls, and frame-exact `seek(t)`.
 */
export function TakuOrbitalsView({ compact = false }: { compact?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<MountedLanesPanel | null>(null);
  const initial = takuOrbitalsBus.get();
  const [orbFamily, setOrbFamily] = useState<OrbFamily>(initial.orbFamily);
  const [playing, setPlaying] = useState<boolean>(initial.playing);
  const [time, setTime] = useState<number>(initial.time);
  const timeRef = useRef<number>(initial.time);
  const playingRef = useRef<boolean>(initial.playing);

  // Keep local state synchronized with `takuOrbitalsBus` (used by `window.__takuFilm` & sibling views)
  useEffect(() => {
    return takuOrbitalsBus.subscribe((snap) => {
      setOrbFamily(snap.orbFamily);
      setPlaying(snap.playing);
      playingRef.current = snap.playing;
      timeRef.current = snap.time;
      setTime(snap.time);
      if (panelRef.current) {
        panelRef.current.render(takuOrbitalsScenario.viewAt(snap.time), snap.time);
      }
    });
  }, []);

  // Mount real `@kvnloo/orbitals` LanesPanel (re-mounts cleanly when orbFamily changes)
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = "";
    const panel = mountLanesPanel(el, {
      theme: takuThemeForOrb(orbFamily),
      orb: orbFamily,
      board: "v2",
      layout: compact ? "phone" : "auto",
      size: compact ? 200 : 310,
      phoneSize: 164,
      fps: 30,
      dev: false,
    });
    panelRef.current = panel;
    const t0 = timeRef.current;
    panel.render(takuOrbitalsScenario.viewAt(t0), t0);
    return () => {
      panel.destroy();
      panelRef.current = null;
    };
  }, [orbFamily, compact]);

  // Smooth playback loop when playing (paused immediately on seek or film capture)
  useEffect(() => {
    playingRef.current = playing;
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let lastUi = last;
    const dur = takuOrbitalsScenario.duration;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!playingRef.current) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const next = (timeRef.current + dt) % dur;
      timeRef.current = next;
      takuOrbitalsBus.setTimeSilent(next);
      panelRef.current?.render(takuOrbitalsScenario.viewAt(next), next);
      if (now - lastUi >= 80) {
        lastUi = now;
        setTime(next);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const caption = takuOrbitalsScenario.captionAt(time).text;

  const onOrbPick = (next: OrbFamily) => {
    takuOrbitalsBus.setOrbFamily(next);
  };

  const onTogglePlay = () => {
    takuOrbitalsBus.setPlaying(!playing);
  };

  const onScrub = (next: number) => {
    takuOrbitalsBus.seek(next);
  };

  return (
    <div className={`tk-orb-wrap${compact ? " is-compact" : ""}`} data-chrome data-testid="taku-orbitals" data-orb-family={orbFamily}>
      <div className="tk-orb-toolbar">
        <div className="tk-orb-families" role="group" aria-label="Orb family">
          {ORB_FAMILIES.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`tk-pill-btn${orbFamily === f.id ? " is-on" : ""}`}
              data-testid={`orb-family-${f.id}`}
              onClick={() => onOrbPick(f.id)}
              title={f.blurb}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="tk-orb-transport">
          <button type="button" className="tk-pill-btn is-dark" data-testid="orb-play-toggle" onClick={onTogglePlay}>
            {playing ? "Pause" : "Play"}
          </button>
          <input
            type="range"
            className="tk-scrub"
            aria-label="Orbitals timeline"
            min={0}
            max={takuOrbitalsScenario.duration}
            step={0.1}
            value={Number(time.toFixed(1))}
            onChange={(e) => onScrub(Number(e.target.value))}
          />
          <span className="tk-mono tk-time" data-testid="orb-time">
            {time.toFixed(1)}s / {takuOrbitalsScenario.duration}s
          </span>
        </div>
      </div>

      <div className="tk-orb-beats" role="group" aria-label="Scenario beats">
        {TAKU_ORBITALS_BEATS.map((b) => {
          const active = Math.abs(time - b.t) < 2.2;
          return (
            <button
              key={b.id}
              type="button"
              className={`tk-beat-chip${active ? " is-on" : ""}`}
              onClick={() => onScrub(b.t)}
            >
              {b.label}
            </button>
          );
        })}
        <span className="tk-orb-caption" title={caption}>{caption}</span>
      </div>

      <div className="tk-orb-stage" data-scroll>
        <div ref={hostRef} className="tk-orb-mount" data-testid="orbitals-panel-host" />
      </div>
    </div>
  );
}
