/**
 * CSP for an MCP App View from `_meta.ui.csp`. Mirrors `plugin/apps/csp.py`; both are checked against
 * `test/csp-vectors.json`. The sandbox server sends this policy as a header (authoritative; the View's
 * srcdoc frame inherits it) and the sandbox proxy also injects it as a <meta> (defence in depth).
 */
import type { McpUiResourceCsp } from "./types.ts";

export const KEYS = ["connectDomains", "resourceDomains", "frameDomains", "baseUriDomains"] as const;
const MAX_DOMAINS = 32;
const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const DOMAIN = new RegExp(
  `^(?:(?:https|wss)://(?:\\*\\.)?${LABEL}(?:\\.${LABEL})*|(?:http|ws)://(?:localhost|127\\.0\\.0\\.1|\\[::1\\]))(?::[0-9]{1,5})?$`,
);

export function cleanDomains(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.length > 253) continue;
    const d = item.toLowerCase();
    if (DOMAIN.test(d) && !out.includes(d)) out.push(d);
  }
  return out.slice(0, MAX_DOMAINS);
}

export function cleanCsp(meta: unknown): McpUiResourceCsp {
  const m = meta && typeof meta === "object" && !Array.isArray(meta) ? (meta as Record<string, unknown>) : {};
  const out: McpUiResourceCsp = {};
  for (const k of KEYS) {
    const v = cleanDomains(m[k]);
    if (v.length) out[k] = v;
  }
  return out;
}

export function buildCsp(meta: unknown, frameAncestors?: string): string {
  const csp = cleanCsp(meta);
  const res = (csp.resourceDomains ?? []).join(" ");
  const connect = (csp.connectDomains ?? []).join(" ") || "'none'";
  const frames = (csp.frameDomains ?? []).join(" ") || "'none'";
  const base = (csp.baseUriDomains ?? []).join(" ") || "'self'";
  const src = (...parts: string[]) => parts.filter(Boolean).join(" ");
  const directives = [
    "default-src 'none'",
    src("script-src 'self' 'unsafe-inline'", res),
    src("style-src 'self' 'unsafe-inline'", res),
    src("img-src 'self' data:", res),
    src("font-src 'self'", res),
    src("media-src 'self' data:", res),
    `connect-src ${connect}`,
    `frame-src ${frames}`,
    "object-src 'none'",
    `base-uri ${base}`,
    "form-action 'none'",
  ];
  if (frameAncestors) directives.push(`frame-ancestors ${frameAncestors}`);
  return directives.join("; ");
}

/** Origins a View may reach over the network, for the card header ("network: …"). */
export function networkOrigins(meta: unknown): string[] {
  return cleanCsp(meta).connectDomains ?? [];
}
