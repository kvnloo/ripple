import { useEffect, useState } from "react";

interface Info { description?: string; stargazers_count?: number; open_issues_count?: number; pushed_at?: string; default_branch?: string; language?: string; private?: boolean }

const ago = (iso?: string) => {
  if (!iso) return "";
  const d = (Date.now() - Date.parse(iso)) / 3_600_000;
  return d < 1 ? "just now" : d < 48 ? `${Math.round(d)}h ago` : `${Math.round(d / 24)}d ago`;
};

/** A repo window: GitHub's public metadata when it answers (private repos do not), links and the clone line always. */
export function RepoCard({ slug }: { slug: string }) {
  const [info, setInfo] = useState<Info | "private" | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`https://api.github.com/repos/${slug}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(
      (j: Info) => live && setInfo(j), () => live && setInfo("private"));
    return () => { live = false; };
  }, [slug]);
  const i = info && info !== "private" ? info : null;
  const gh = `https://github.com/${slug}`;
  return (
    <div className="dk-repo" data-testid="repo-card" data-scroll>
      <b className="dk-repo-name">{slug}</b>
      <span className="dk-repo-desc">{i?.description ?? (info === "private" ? "private repo or offline: metadata unavailable" : info ? "" : "loading…")}</span>
      {i && <span className="dk-repo-meta">{[i.language, i.stargazers_count !== undefined && `★ ${i.stargazers_count}`, i.open_issues_count !== undefined && `${i.open_issues_count} open`, i.default_branch, i.pushed_at && `pushed ${ago(i.pushed_at)}`].filter(Boolean).join(" · ")}</span>}
      <span className="dk-repo-links">
        <a href={gh} target="_blank" rel="noreferrer">GitHub</a><a href={`${gh}/pulls`} target="_blank" rel="noreferrer">PRs</a>
        <a href={`${gh}/issues`} target="_blank" rel="noreferrer">issues</a><a href={`${gh}/actions`} target="_blank" rel="noreferrer">actions</a>
      </span>
      <code className="dk-repo-clone">git clone https://github.com/{slug}.git</code>
    </div>
  );
}
