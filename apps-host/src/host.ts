/**
 * A spec-compliant MCP Apps host for one View (SEP-1865, 2026-01-26), with no framework.
 *
 * The View runs behind a sandbox proxy on a *different origin* (`sandboxOrigin`). Everything it sends is
 * untrusted: messages are accepted only from that proxy's window and origin, parsed by `parseInbound`, and
 * answered only for the methods below. `tools/call` never reaches an MCP server from here: it goes to
 * `onToolCall`, which (in Ripple) writes a call into the room for the machine that runs the app.
 *
 * ephemeral-ui cards are not MCP Apps: they speak the kit's `eui:*` messages, parsed by the same boundary
 * parser Ripple's review surface uses (`src/review/cards.ts`), with the same injected size reporter.
 */
import { parseEuiMessage, withSizeReporter, type EuiIntent } from "../../src/review/cards.ts";
import { cleanCsp } from "./csp.ts";
import { ERR, fail, note, ok, parseInbound, type JsonRpcId } from "./jsonrpc.ts";
import type { CallToolResult, McpUiResourceCsp } from "./types.ts";

export const PROTOCOL_VERSION = "2026-01-26";
export const HOST_INFO = { name: "ripple", version: "0.1.0" };
const MAX_HEIGHT = 2400;

export class DeclinedError extends Error {}

export interface AppViewOptions {
  sandboxOrigin: string;
  html: string;
  kind: "mcp" | "ephemeral-ui";
  csp?: McpUiResourceCsp;
  /** Tools this View may call (the app-visible tools the owner shares). Anything else is refused here. */
  tools: { name: string; readOnly: boolean }[];
  toolInput?: Record<string, unknown>;
  toolResult?: CallToolResult;
  toolName?: string;
  theme?: "light" | "dark";
  platform?: "web" | "desktop" | "mobile";
  width?: number;
  onToolCall(name: string, args: Record<string, unknown>): Promise<CallToolResult>;
  onSize?(height: number): void;
  onLog?(entry: { level: string; data: unknown }): void;
  onIntent?(intent: EuiIntent): void;
  onReady?(): void;
}

export class AppView {
  readonly frame: HTMLIFrameElement;
  private initialized = false;
  private torn = false;
  private nextId = 1;
  private waiting = new Map<JsonRpcId, (v: unknown) => void>();
  private lastResult?: CallToolResult;
  private readonly csp: McpUiResourceCsp;
  private readonly listener = (e: MessageEvent) => this.receive(e);

  constructor(container: HTMLElement, private opts: AppViewOptions) {
    if (new URL(opts.sandboxOrigin).origin === location.origin) throw new Error("the app sandbox must be a different origin");
    this.csp = cleanCsp(opts.csp);
    const src = new URL("/sandbox.html", opts.sandboxOrigin);
    src.searchParams.set("csp", JSON.stringify(this.csp));
    src.searchParams.set("host", location.origin);
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin"); // SEP-1865: the proxy MUST have both
    frame.setAttribute("referrerpolicy", "no-referrer");
    frame.className = "ripple-app-frame nodrag nowheel";
    frame.title = "app";
    frame.src = src.toString();
    this.frame = frame;
    window.addEventListener("message", this.listener);
    container.appendChild(frame);
  }

  /** The card's latest result (from the room): every device's View shows the same state. */
  setToolResult(result: CallToolResult | undefined) {
    if (!result || JSON.stringify(result) === JSON.stringify(this.lastResult)) return;
    this.lastResult = result;
    if (this.initialized) this.post(note("ui/notifications/tool-result", result as Record<string, unknown>));
  }

  async teardown() {
    if (this.torn) return;
    this.torn = true;
    if (this.initialized && this.opts.kind === "mcp") {
      const id = `teardown-${this.nextId++}`;
      await Promise.race([new Promise((r) => { this.waiting.set(id, r); this.post({ jsonrpc: "2.0", id, method: "ui/resource-teardown", params: {} }); }),
        new Promise((r) => setTimeout(r, 500))]);
    }
    window.removeEventListener("message", this.listener);
    this.frame.remove();
  }

  private post(message: unknown) {
    this.frame.contentWindow?.postMessage(message, this.opts.sandboxOrigin);
  }

  private receive(event: MessageEvent) {
    if (event.source !== this.frame.contentWindow || event.origin !== new URL(this.opts.sandboxOrigin).origin) return;
    const raw = event.data as Record<string, unknown> | null;
    if (raw && raw.method === "ui/notifications/sandbox-proxy-ready") {
      const html = this.opts.kind === "ephemeral-ui" ? withSizeReporter(this.opts.html) : this.opts.html;
      this.post(note("ui/notifications/sandbox-resource-ready", { html, csp: this.csp }));
      return;
    }
    if (this.opts.kind === "ephemeral-ui") return this.receiveEui(raw);
    const msg = parseInbound(raw);
    if (!msg) return;
    if (msg.kind === "response") {
      const done = this.waiting.get(msg.msg.id);
      if (done) { this.waiting.delete(msg.msg.id); done(msg.msg.result); }
      return;
    }
    if (msg.kind === "notification") return this.notification(msg.msg.method, msg.msg.params ?? {});
    void this.request(msg.msg.id, msg.msg.method, msg.msg.params ?? {});
  }

  private receiveEui(raw: unknown) {
    const m = parseEuiMessage(raw);
    if (!m) return;
    if (m.type === "size") this.opts.onSize?.(Math.min(m.height, MAX_HEIGHT));
    else if (m.type === "ready") { this.initialized = true; this.opts.onReady?.(); }
    else this.opts.onIntent?.(m.detail);
  }

  private notification(method: string, params: Record<string, unknown>) {
    switch (method) {
      case "ui/notifications/initialized":
        if (this.initialized) return;
        this.initialized = true;
        this.post(note("ui/notifications/tool-input", { arguments: this.opts.toolInput ?? {} }));
        if (this.opts.toolResult) this.setToolResultNow(this.opts.toolResult);
        this.opts.onReady?.();
        return;
      case "ui/notifications/size-changed": {
        const h = Number(params.height);
        if (Number.isFinite(h) && h > 0) this.opts.onSize?.(Math.min(Math.round(h), MAX_HEIGHT));
        return;
      }
      case "notifications/message":
        this.opts.onLog?.({ level: String(params.level ?? "info").slice(0, 16), data: params.data });
        return;
      default:
        return; // unknown notifications are dropped
    }
  }

  private setToolResultNow(result: CallToolResult) {
    this.lastResult = result;
    this.post(note("ui/notifications/tool-result", result as Record<string, unknown>));
  }

  private async request(id: JsonRpcId, method: string, params: Record<string, unknown>) {
    switch (method) {
      case "ui/initialize":
        return this.post(ok(id, {
          protocolVersion: PROTOCOL_VERSION,
          hostInfo: HOST_INFO,
          hostCapabilities: { serverTools: {}, logging: {}, sandbox: { csp: this.csp } },
          hostContext: {
            theme: this.opts.theme ?? "dark",
            displayMode: "inline",
            availableDisplayModes: ["inline"],
            platform: this.opts.platform ?? "web",
            containerDimensions: { width: this.opts.width ?? 400, maxHeight: MAX_HEIGHT },
            locale: navigator.language,
            ...(this.opts.toolName ? { toolInfo: { tool: { name: this.opts.toolName, inputSchema: { type: "object" } } } } : {}),
          },
        }));
      case "ping":
        return this.post(ok(id, {}));
      case "ui/request-display-mode":
        return this.post(ok(id, { mode: "inline" }));
      case "tools/call": {
        if (!this.initialized) return this.post(fail(id, ERR.invalidRequest, "not initialized"));
        const name = params.name;
        const args = params.arguments ?? {};
        if (typeof name !== "string" || typeof args !== "object" || args === null || Array.isArray(args))
          return this.post(fail(id, ERR.invalidParams, "tools/call needs name and an arguments object"));
        if (!this.opts.tools.some((t) => t.name === name))
          return this.post(fail(id, ERR.denied, `${name} is not a tool this app may call here`));
        try {
          const result = await this.opts.onToolCall(name, args as Record<string, unknown>);
          if (!this.torn) this.post(ok(id, result));
        } catch (err) {
          if (this.torn) return;
          if (err instanceof DeclinedError) this.post(fail(id, ERR.declined, `declined: ${err.message}`));
          else this.post(fail(id, ERR.internal, err instanceof Error ? err.message.slice(0, 300) : "failed"));
        }
        return;
      }
      default:
        // resources/read, ui/open-link, ui/message, ui/update-model-context: not offered by this host.
        return this.post(fail(id, ERR.methodNotFound, `${method.slice(0, 60)} is not supported by Ripple`));
    }
  }
}
