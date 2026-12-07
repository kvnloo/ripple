import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import "./tokens.css";
import "./kit.css";

/**
 * Ripple desk UI kit: the only controls the desk uses.
 * Rules: every control is >= 44px to touch (visually 36 on desktop), has a fixed footprint (a label or counter
 * change never moves its neighbours), and borrows every value from tokens.css.
 */

export type Tone = "primary" | "quiet" | "ghost";

export function Button({ tone = "quiet", width, on, icon, children, ...p }: { tone?: Tone; width?: number; on?: boolean; icon?: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} className={`ku-btn ku-${tone}${on ? " is-on" : ""}${p.className ? " " + p.className : ""}`} style={width ? { width, ...p.style } : p.style}>
      {icon && <span className="ku-ico" aria-hidden>{icon}</span>}
      {children !== undefined && <span className="ku-lab">{children}</span>}
    </button>
  );
}

export function IconButton({ label, children, on, ...p }: { label: string; on?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={label} title={label} {...p} className={`ku-btn ku-quiet ku-icon${on ? " is-on" : ""}${p.className ? " " + p.className : ""}`}><span className="ku-ico" aria-hidden>{children}</span></button>;
}

export function Segmented<T extends string | number>({ value, options, onChange, label, testid, fit }: { value: T; options: { id: T; label: ReactNode; testid?: string }[]; onChange: (v: T) => void; label: string; testid?: string; fit?: boolean }) {
  return (
    <span className={`ku-seg${fit ? " is-fit" : ""}`} role="group" aria-label={label} data-testid={testid}>
      {options.map((o) => (
        <button key={String(o.id)} type="button" className={o.id === value ? "is-on" : ""} aria-pressed={o.id === value} data-testid={o.testid} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </span>
  );
}

export interface MenuItem<T extends string | number> { id: T; label: ReactNode; hint?: ReactNode; active?: boolean; disabled?: boolean }

/** A designed menu: replaces the native <select>. Opens up or down, closes on outside press / Escape / choice. */
export function Menu<T extends string | number>({ label, trigger, items, onPick, dir = "down", align = "start", testid, width, head, bare }: { label: string; trigger: ReactNode; items: MenuItem<T>[]; onPick: (id: T) => void; dir?: "up" | "down"; align?: "start" | "end"; testid?: string; width?: number; head?: string; bare?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("pointerdown", away, true); window.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <span className="ku-menu" ref={root}>
      <button type="button" className={`ku-btn ku-quiet ku-trigger${open ? " is-on" : ""}`} aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={label} data-testid={testid} style={width ? { width } : undefined} onClick={() => setOpen((o) => !o)}>
        <span className="ku-lab">{trigger}</span>{!bare && <span className="ku-caret" aria-hidden />}
      </button>
      {open && (
        <div id={id} role="menu" className={`ku-pop ku-${dir} ku-al-${align}`} data-chrome>
          {head && <div className="ku-pop-head">{head}</div>}
          {items.map((it) => (
            <button key={String(it.id)} type="button" role="menuitem" disabled={it.disabled} className={it.active ? "is-on" : ""} data-testid={testid ? `${testid}-${it.id}` : undefined} onClick={() => { setOpen(false); onPick(it.id); }}>
              <span>{it.label}</span>{it.hint !== undefined && <small>{it.hint}</small>}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

/** Save state: a fixed-width pill whose dot carries the meaning (still / pulsing / red). */
export function StatusPill({ state, testid }: { state: "saved" | "saving" | "error"; testid?: string }) {
  return <span className="ku-status" data-state={state} data-testid={testid} role="status"><i aria-hidden /><b>{state === "saved" ? "Saved" : state === "saving" ? "Saving" : "Not saved"}</b></span>;
}

export const Kbd = ({ children }: { children: ReactNode }) => <kbd className="ku-kbd">{children}</kbd>;

export function Chip({ children, tone, testid }: { children: ReactNode; tone?: "live" | "idle"; testid?: string }) {
  return <span className={`ku-chip${tone ? " is-" + tone : ""}`} data-testid={testid}>{children}</span>;
}

/** A modal-ish panel: a centred card on desktop, a bottom sheet on phones. Fades/rises in, and out. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (open) { setMounted(true); const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true))); return () => cancelAnimationFrame(r); }
    setShown(false);
    const t = window.setTimeout(() => setMounted(false), 300);
    return () => window.clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!mounted) return null;
  return (
    <div className={`ku-sheet${shown ? " is-open" : ""}`} data-chrome onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><IconButton label="Close" onClick={onClose}>×</IconButton></header>
        <div className="ku-sheet-body">{children}</div>
      </section>
    </div>
  );
}
