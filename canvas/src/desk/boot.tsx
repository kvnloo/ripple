import { createRoot } from "react-dom/client";
import { initToken } from "@ripple/web/auth";
import { Desk } from "./Desk";
import { openBoard, pickStore } from "./store";

/**
 * The spatial desk page: `/?mode=desk&board=<id>#t=<token>`. No Loro room, no relay: a board is its owner's desk,
 * stored on the server that serves it (token-guarded) or, off the server, in localStorage.
 *   ?board=<id>   which board (default pretotypes; unknown ids that have a seed are created from it)
 *   ?test=1       exposes window.__desk for the specs
 */
export async function mountDesk(root: HTMLElement) {
  initToken();
  const q = new URLSearchParams(location.search);
  const store = await pickStore();
  const board = await openBoard(store, q.get("board") ?? "pretotypes");
  createRoot(root).render(<Desk initial={board} store={store} test={q.has("test")} film={q.has("film")} />);
}
