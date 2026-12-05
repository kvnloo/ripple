/**
 * The `app` card and the room data for proxied calls (CONTRACT v2 proposal, docs/APPS.md §2-§3).
 * Field names match what the hermes-ripple bridge sends (`plugin/apps/cards.py`).
 */
export type BlobRef = { sha256: string; size: number; mime: string };
export type Author = { peerId: string; kind: "human" | "agent"; ownerPeerId?: string; name: string };

export type McpUiResourceCsp = {
  connectDomains?: string[];
  resourceDomains?: string[];
  frameDomains?: string[];
  baseUriDomains?: string[];
};

export type RunsOn = { peerId: string; name: string; machine: string };

export interface AppCardData {
  title: string;
  source: "mcp" | "ephemeral-ui";
  app: { id: string; server?: string; tool?: string; resourceUri?: string; kind?: string; fixture?: string; catalogVersion?: string };
  html: BlobRef;
  csp: McpUiResourceCsp;
  toolInput?: Record<string, unknown>;
  toolResult?: CallToolResult;
  tools: { name: string; readOnly: boolean }[];
  runsOn: RunsOn;
  calls: CallSummary[];
  permissionsRequested?: string[];
  prefersBorder?: boolean;
}

export interface AppCard {
  id: string;
  type: "app";
  x: number; y: number; w: number; h: number;
  author: Author;
  createdAt: number;
  rev: number;
  state: "ghost" | "live" | "folded";
  data: AppCardData;
}

export type CallToolResult = {
  content?: unknown[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
  _meta?: Record<string, unknown>;
};

/** Requested by any device (`pending`); every later status is written only by the machine that runs the app. */
export type CallStatus = "pending" | "pending_approval" | "running" | "ok" | "declined" | "error" | "expired";
export const TERMINAL: ReadonlySet<CallStatus> = new Set(["ok", "declined", "error", "expired"]);

export interface AppCall {
  id: string;
  cardId: string;
  tool: string;
  arguments: Record<string, unknown>;
  at: number;
  by: Author & { device?: string };
  status: CallStatus;
  result?: CallToolResult;
  error?: string;
  reason?: string; // agent requests: why
  updatedAt?: number;
}

export type CallSummary = { id: string; tool: string; by: string; status: CallStatus; at: number };

/** Who is looking: one owner (`ownerPeerId`) may look from several devices (CONTRACT v1 roles). */
export interface Viewer {
  peerId: string;
  ownerPeerId: string;
  name: string;
  device: string;
  role: "room" | "dock";
}

/**
 * What the apps host needs from the room. The harness implements it over a loopback relay
 * (`relayRoom.ts`); `loroRoom.ts` implements it over the canvas's LoroDoc and blob store.
 */
export interface AppRoom {
  readonly viewer: Viewer;
  cards(): AppCard[];
  card(id: string): AppCard | undefined;
  onChange(handler: () => void): () => void;
  putCard(card: AppCard): void;
  getBlob(ref: BlobRef): Promise<Uint8Array>;
  putBlob(bytes: Uint8Array, mime: string): Promise<BlobRef>;
  calls(): AppCall[];
  call(id: string): AppCall | undefined;
  onCall(handler: (call: AppCall) => void): () => void;
  putCall(call: AppCall): void;
}
