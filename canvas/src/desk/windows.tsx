import { useEffect, useState } from "react";
import type { Win } from "@kvnloo/canvas-wm";
import { withT } from "@ripple/web/auth";

/**
 * What a window shows, by kind. `dzi` draws nothing here: its pixels come from the desk's one tile canvas,
 * which sits under the window chrome. Everything heavy is lazy or attribute-driven: `<video>` is played and
 * paused by the desk's frame loop (only on-screen video plays), iframes load lazily.
 */
export function WindowBody({ win, focused, src }: { win: Win; focused: boolean; src?: string }) {
  const p = win.props ?? {};
  switch (win.kind) {
    case "dzi":
      return <div className="dk-dzi" data-testid={`dzi-${win.id}`} />;
    case "video":
      // preload=metadata + poster: an off-screen 8K video costs one tiny request, not a decode
      return <video data-win={win.id} data-testid={`video-${win.id}`} src={src} poster={typeof p.poster === "string" ? withT(p.poster) : undefined} muted loop playsInline preload="metadata" disablePictureInPicture />;
    case "image":
      return <img src={src} alt={win.title} loading="lazy" decoding="async" draggable={false} />;
    case "audio":
      return <audio src={src} controls preload="none" />;
    case "pdf":
    case "web":
      return <iframe src={src} title={win.title} loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups" style={{ pointerEvents: focused ? "auto" : "none" }} />;
    case "glb":
      return <div className="dk-note">3D (GLB) windows are not rendered yet: {win.title}</div>;
    case "code":
    case "markdown":
      return <TextBody src={src} />;
    case "repo":
      return (
        <div className="dk-repo">
          <b>{win.src}</b>
          <a href={`https://github.com/${win.src}`} target="_blank" rel="noreferrer">open on GitHub</a>
        </div>
      );
    case "note":
      return <div className="dk-note">{typeof p.text === "string" ? p.text : ""}</div>;
  }
}

function TextBody({ src }: { src?: string }) {
  const [text, setText] = useState("loading…");
  useEffect(() => {
    if (!src) return;
    let live = true;
    fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))).then((t) => live && setText(t.slice(0, 200_000)), (e) => live && setText(`could not load: ${e.message}`));
    return () => { live = false; };
  }, [src]);
  return <pre className="dk-text" data-scroll>{text}</pre>;
}
