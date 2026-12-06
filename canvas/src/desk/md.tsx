import { Fragment, type ReactNode } from "react";

/**
 * Markdown and code as React nodes. No HTML string is ever built, so nothing in the source can inject markup:
 * text is text, links keep only http(s)/mailto/relative hrefs. A small subset on purpose (what notes and READMEs use).
 */
const SAFE_HREF = /^(https?:|mailto:|#|\/|\.\.?\/)/i;

function inline(src: string, key = ""): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0, m: RegExpExecArray | null, n = 0;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push(src.slice(last, m.index));
    const t = m[0], k = `${key}${n++}`;
    if (m[1]) out.push(<code key={k}>{t.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k}>{inline(t.slice(2, -2), k)}</strong>);
    else if (m[3]) out.push(<em key={k}>{inline(t.slice(1, -1), k)}</em>);
    else {
      const [, label, href] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t)!;
      out.push(SAFE_HREF.test(href!) ? <a key={k} href={href} target="_blank" rel="noreferrer noopener">{label}</a> : <span key={k}>{label}</span>);
    }
    last = m.index + t.length;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

export function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0, k = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    const key = k++;
    const fence = /^```(\w*)/.exec(line);
    if (fence) {
      const body: string[] = [];
      for (i++; i < lines.length && !lines[i]!.startsWith("```"); i++) body.push(lines[i]!);
      i++;
      blocks.push(<pre key={key} className="dk-code"><Code text={body.join("\n")} lang={fence[1] || "txt"} /></pre>);
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) { const Tag = `h${h[1]!.length}` as "h1"; blocks.push(<Tag key={key}>{inline(h[2]!, `${key}h`)}</Tag>); i++; continue; }
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { blocks.push(<hr key={key} />); i++; continue; }
    if (/^>\s?/.test(line)) {
      const q: string[] = [];
      for (; i < lines.length && /^>\s?/.test(lines[i]!); i++) q.push(lines[i]!.replace(/^>\s?/, ""));
      blocks.push(<blockquote key={key}>{inline(q.join(" "), `${key}q`)}</blockquote>);
      continue;
    }
    const li = /^\s*([-*]|\d+\.)\s+/.exec(line);
    if (li) {
      const ordered = /\d/.test(li[1]!);
      const items: string[] = [];
      for (; i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i]!); i++) items.push(lines[i]!.replace(/^\s*([-*]|\d+\.)\s+/, ""));
      const kids = items.map((t, j) => <li key={j}>{inline(t, `${key}l${j}`)}</li>);
      blocks.push(ordered ? <ol key={key}>{kids}</ol> : <ul key={key}>{kids}</ul>);
      continue;
    }
    if (!line.trim()) { i++; continue; }
    const p: string[] = [];
    for (; i < lines.length && lines[i]!.trim() && !/^(#{1,6}\s|```|>|\s*([-*]|\d+\.)\s)/.test(lines[i]!); i++) p.push(lines[i]!);
    blocks.push(<p key={key}>{inline(p.join(" "), `${key}p`)}</p>);
  }
  return <div className="dk-md" data-testid="markdown">{blocks}</div>;
}

const KEYWORDS = new Set(("const let var function return if else for while do switch case break continue new class extends import export from default async await try catch finally throw typeof instanceof in of interface type enum implements public private readonly static void null undefined true false this super " +
  "def lambda pass with as yield raise global nonlocal and or not is None True False self fn mut pub struct impl use match loop where trait").split(" "));

/** A tokenizer, not a parser: comments, strings, numbers, keywords. Enough to read code in a window. */
export function Code({ text, lang }: { text: string; lang: string }) {
  const hash = lang === "py" || lang === "python" || lang === "sh" || lang === "bash" || lang === "yaml" || lang === "yml" || lang === "toml";
  const re = new RegExp(`(${hash ? "#.*" : "\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/"})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(\\b\\d[\\d_.]*\\b)|([A-Za-z_$][\\w$]*)`, "g");
  const out: ReactNode[] = [];
  let last = 0, m: RegExpExecArray | null, n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : KEYWORDS.has(m[4]!) ? "k" : "";
    out.push(cls ? <span key={n++} className={`tk-${cls}`}>{m[0]}</span> : <Fragment key={n++}>{m[0]}</Fragment>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <code data-lang={lang}>{out}</code>;
}

export const langOf = (src = "", given?: unknown) => (typeof given === "string" && given ? given : (/\.([a-z0-9]+)(?:[?#].*)?$/i.exec(src)?.[1] ?? "txt").toLowerCase());
