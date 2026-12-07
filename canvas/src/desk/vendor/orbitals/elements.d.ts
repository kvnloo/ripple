/**
 * Type declarations for vendored `@kvnloo/orbitals/elements` v0.3.0.
 * Provenance: copied verbatim from `kvnloo/orbitals@v0.3.0` (commit `72e6d19`, dist/elements.js, MIT License).
 */
import type { OrbitalsTheme } from "./orbitals.js";

export type ElementState = "running" | "claimed" | "paused" | "stale" | "blocked" | "unknown";
export type ElementEffort = "min" | "standard" | "high" | "max";

export interface ElementFamily {
  id: string;
  label: string;
  blurb: string;
  ids: readonly string[];
}

export interface ElementMeta {
  id: string;
  number: string;
  symbol: string;
  family: string;
  label: string;
  description: string;
  tier: "expressible" | "named-hybrid" | "not-inferred" | "unspecified";
  accent: string;
  hotl: {
    status: string;
    kinds: readonly string[];
    fanIn?: string | null;
    requires: readonly string[];
  };
}

export interface ElementSpec {
  id: string;
  state?: ElementState;
  provider?: string;
  effort?: ElementEffort;
  label?: string;
  orb?: boolean;
  activeNodes?: number[];
  activeEdges?: number[];
}

export interface MountedElement {
  update(next: string | ElementSpec): void;
  setState(s: ElementState | null): void;
  setTheme(t: string | Partial<OrbitalsTheme>): void;
  seek(t: number | null): void;
  readonly spec: ElementSpec;
  destroy(): void;
}

export const ELEMENT_FAMILIES: readonly ElementFamily[];
export const ELEMENT_IDS: readonly string[];
export const ELEMENT_STATES: readonly ElementState[];
export const ELEMENTS: Record<string, ElementMeta>;
export const ELEMENT_LOOP: number;

export function elementMeta(id: string): ElementMeta;
export function elementPills(meta: ElementMeta): Array<{ kind: string; text: string }>;

export function renderElement(
  specOrId: string | ElementSpec,
  t?: number,
  opts?: {
    theme?: string | Partial<OrbitalsTheme>;
    size?: number | "fluid" | null;
    reduce?: boolean;
    labels?: boolean;
    showOrbits?: boolean;
    showStatusBadge?: boolean;
  },
): string;

export function renderElementCard(
  specOrId: string | ElementSpec,
  t?: number,
  opts?: {
    theme?: string | Partial<OrbitalsTheme>;
    root?: boolean;
    selected?: boolean;
    interactive?: boolean;
    labels?: boolean;
    showOrbits?: boolean;
    stageSize?: number | null;
  },
): string;

export function renderElementsTable(
  listOrOpts?: Array<string | ElementSpec> | Record<string, unknown>,
  t?: number,
  opts?: {
    theme?: string | Partial<OrbitalsTheme>;
    state?: ElementState;
    provider?: string;
    effort?: ElementEffort;
    selected?: string | null;
    interactive?: boolean;
    includeUnknown?: boolean;
    showOrbits?: boolean;
    labels?: boolean;
  },
): string;

export function mountElement(
  el: HTMLElement,
  opts?: {
    spec?: string | ElementSpec;
    id?: string;
    state?: ElementState;
    theme?: string | Partial<OrbitalsTheme>;
    size?: number | "fluid" | null;
    labels?: boolean;
    showOrbits?: boolean;
    showStatusBadge?: boolean;
    hover?: boolean;
    fps?: number;
    reduce?: "auto" | boolean;
  },
): MountedElement;

export function mountElementCard(
  el: HTMLElement,
  opts?: {
    spec?: string | ElementSpec;
    id?: string;
    state?: ElementState;
    theme?: string | Partial<OrbitalsTheme>;
    hover?: boolean;
    fps?: number;
    reduce?: "auto" | boolean;
  },
): MountedElement;
