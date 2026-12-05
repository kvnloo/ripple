/**
 * The MCP Apps sandbox proxy (SEP-1865 "Sandbox proxy"). It runs on the sandbox origin, a different origin
 * from the canvas, inside an iframe with `allow-scripts allow-same-origin`. The page that serves it sends a
 * `Content-Security-Policy` header built from the app's `_meta.ui.csp` (`plugin/web.py`), and the View's
 * inner `srcdoc` frame inherits that policy. The proxy also puts the same policy in a `<meta>` (defence in
 * depth) and gives the View an opaque origin (`sandbox="allow-scripts"`), so two apps on one sandbox origin
 * cannot read each other's storage or reach this proxy's DOM.
 *
 * It forwards every message between host and View except `ui/notifications/sandbox-*`, and it never makes
 * up requests of its own.
 */
import { buildCsp } from "../csp.ts";

const PROXY_READY = "ui/notifications/sandbox-proxy-ready";
const RESOURCE_READY = "ui/notifications/sandbox-resource-ready";
const SANDBOX_PREFIX = "ui/notifications/sandbox-";
/** The View never gets allow-same-origin, allow-top-navigation, allow-popups or allow-forms here. */
const VIEW_SANDBOX = "allow-scripts";
const PERMISSIONS: Record<string, string> = { camera: "camera", microphone: "microphone", geolocation: "geolocation", clipboardWrite: "clipboard-write" };

const params = new URLSearchParams(location.search);
const hostOrigin = params.get("host") ?? "";
let declared: unknown = {};
try { declared = JSON.parse(params.get("csp") || "{}"); } catch { declared = {}; }

// The host must be one of the ancestors the server's frame-ancestors allowed. Where the browser tells us
// who embeds us, refuse to talk to anyone else.
const ancestors = (location as Location & { ancestorOrigins?: DOMStringList }).ancestorOrigins;
const hostOk = /^https?:\/\/[^/]+$/.test(hostOrigin) && hostOrigin !== location.origin
  && (!ancestors || ancestors.length === 0 || ancestors[0] === hostOrigin);

let view: HTMLIFrameElement | null = null;

function toHost(message: unknown) {
  if (hostOk) window.parent.postMessage(message, hostOrigin);
}

function withMeta(html: string, policy: string): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy.replace(/"/g, "&quot;")}">`;
  const head = /<head[^>]*>/i.exec(html);
  if (head) return html.slice(0, head.index + head[0].length) + meta + html.slice(head.index + head[0].length);
  return meta + html;
}

function load(p: Record<string, unknown>) {
  if (view || typeof p.html !== "string") return; // one View per proxy
  const policy = buildCsp(declared); // the policy the server sent as a header, from the same metadata
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", VIEW_SANDBOX);
  frame.setAttribute("referrerpolicy", "no-referrer");
  const perms = p.permissions && typeof p.permissions === "object" ? Object.keys(p.permissions as object) : [];
  const allow = perms.filter((k) => k in PERMISSIONS).map((k) => PERMISSIONS[k]).join("; ");
  if (allow) frame.setAttribute("allow", allow);
  frame.title = "app";
  frame.srcdoc = withMeta(p.html, policy);
  document.body.appendChild(frame);
  view = frame;
}

window.addEventListener("message", (event) => {
  const data = event.data as { method?: unknown; params?: unknown } | null;
  if (event.source === window.parent) {
    if (!hostOk || event.origin !== hostOrigin) return;
    if (data && data.method === RESOURCE_READY) return load((data.params ?? {}) as Record<string, unknown>);
    if (data && typeof data.method === "string" && data.method.startsWith(SANDBOX_PREFIX)) return;
    view?.contentWindow?.postMessage(data, "*"); // the View has an opaque origin
    return;
  }
  if (view && event.source === view.contentWindow) {
    if (data && typeof data.method === "string" && data.method.startsWith(SANDBOX_PREFIX)) return;
    toHost(data);
  }
});

toHost({ jsonrpc: "2.0", method: PROXY_READY, params: {} });
