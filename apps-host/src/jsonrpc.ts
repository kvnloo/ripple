/** JSON-RPC 2.0 over postMessage: the boundary parser for everything a View (via the sandbox) sends. */
export type JsonRpcId = string | number;
export type JsonRpcRequest = { jsonrpc: "2.0"; id: JsonRpcId; method: string; params?: Record<string, unknown> };
export type JsonRpcNotification = { jsonrpc: "2.0"; method: string; params?: Record<string, unknown> };
export type JsonRpcResponse = { jsonrpc: "2.0"; id: JsonRpcId; result?: unknown; error?: { code: number; message: string } };
export type Inbound =
  | { kind: "request"; msg: JsonRpcRequest }
  | { kind: "notification"; msg: JsonRpcNotification }
  | { kind: "response"; msg: JsonRpcResponse };

export const ERR = {
  parse: -32700, invalidRequest: -32600, methodNotFound: -32601, invalidParams: -32602, internal: -32603,
  denied: -32000, declined: -32001,
} as const;

const METHOD = /^[A-Za-z][\w/.-]{0,99}$/;

function isId(v: unknown): v is JsonRpcId {
  return (typeof v === "string" && v.length <= 128) || (typeof v === "number" && Number.isSafeInteger(v));
}

function isParams(v: unknown): v is Record<string, unknown> | undefined {
  return v === undefined || (typeof v === "object" && v !== null && !Array.isArray(v));
}

/** Anything that is not a well-formed JSON-RPC 2.0 message returns null (and is dropped). */
export function parseInbound(raw: unknown): Inbound | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const m = raw as Record<string, unknown>;
  if (m.jsonrpc !== "2.0") return null;
  if (typeof m.method === "string") {
    if (!METHOD.test(m.method) || !isParams(m.params)) return null;
    const params = m.params as Record<string, unknown> | undefined;
    if ("id" in m) return isId(m.id) ? { kind: "request", msg: { jsonrpc: "2.0", id: m.id, method: m.method, params } } : null;
    return { kind: "notification", msg: { jsonrpc: "2.0", method: m.method, params } };
  }
  if (isId(m.id) && ("result" in m || "error" in m)) return { kind: "response", msg: m as unknown as JsonRpcResponse };
  return null;
}

export const ok = (id: JsonRpcId, result: unknown): JsonRpcResponse => ({ jsonrpc: "2.0", id, result });
export const fail = (id: JsonRpcId, code: number, message: string): JsonRpcResponse => ({ jsonrpc: "2.0", id, error: { code, message } });
export const note = (method: string, params: Record<string, unknown> = {}): JsonRpcNotification => ({ jsonrpc: "2.0", method, params });
