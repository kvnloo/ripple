import { useEffect, useState } from "react";
import type { RoomStatus, RoomTransport } from "@kvnloo/ripple-sync/transport";

type StatusSource = Pick<RoomTransport, "readOnly" | "onStatus">;

export function watchRoomWarning(transport: StatusSource, update: (warning: string) => void) {
  // Not all transports emit status. Never inherit the previous room’s warning.
  update(roomWarning({ readOnly: !!transport.readOnly, synced: false }));
  return transport.onStatus?.((status) => update(roomWarning(status))) ?? (() => {});
}

export function useRoomWarning(transport: StatusSource) {
  const [warning, setWarning] = useState("");
  useEffect(() => watchRoomWarning(transport, setWarning), [transport]);
  return warning;
}

export function roomWarning(status: Pick<RoomStatus, "readOnly" | "synced"> | null): string {
  if (!status?.readOnly) return "";
  return status.synced ? "Host offline · read-only" : "Waiting for host · read-only";
}
