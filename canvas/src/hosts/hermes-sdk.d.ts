/** The slice of `@hermes/plugin-sdk` the desktop host uses (website/docs/developer-guide/desktop-plugin-sdk.md).
 *  The app provides the module at runtime; the build keeps it external. */
declare module "@hermes/plugin-sdk" {
  import type { ComponentType, ReactNode } from "react";

  type Atom<T> = { get(): T; subscribe(fn: (v: T) => void): () => void };
  type Dock = { pane: string; pos: "top" | "bottom" | "left" | "right" | "center" };
  type Ok<T = object> = ({ ok: true } & T) | { ok: false; reason?: string; error?: string };

  export const host: {
    openWorkspace?: (id: string, o: { render: () => ReactNode; title?: string; minWidth?: string; dock?: Dock; onClose?: () => void }) => () => void;
    paneVisibility?: (paneId: string) => Atom<boolean>;
    navigate(path: string): void;
    notify(n: { kind: "info" | "warning" | "error" | "success"; message: string }): void;
    composer: { submit(sessionId: string | null, text: string): boolean };
  };

  export type PluginContext = {
    rest<T = unknown>(path: string, init?: { method?: string; body?: unknown }): Promise<T>;
    onEvent(name: string, fn: (e: { payload?: Record<string, unknown> }) => void): () => void;
    onDispose(fn: () => void): void;
    register(c: object): () => void;
    registerMany(cs: object[]): () => void;
    runAction?: (id: string) => Ok;
    files: { writeText(folder: string, path: string, text: string): Promise<Ok> };
  };

  export const PALETTE_AREA: string;
  export const ROUTES_AREA: string;
  export const SIDEBAR_NAV_AREA: string;
  export const STATUSBAR_AREAS: { left: string; right: string };
  export const TRANSCRIPT_DIRECTIVE_AREA: string;
  export const Button: ComponentType<{ variant?: "ghost" | "outline" | "default"; size?: "xs" | "sm" | "default"; title?: string; onClick?: () => void; children?: ReactNode; "aria-pressed"?: boolean }>;
}
