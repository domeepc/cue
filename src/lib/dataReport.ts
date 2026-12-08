import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { plural } from "./format";

type Data = FunctionReturnType<typeof api.users.exportData>;

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const STATUS: Record<string, string> = { want: "Want to watch", watching: "Watching", finished: "Finished", dropped: "Dropped" };

// public/favicon.svg, inlined so it's drawn before the print dialog opens (an <img> might still be loading).
const LOGO = `<svg class="logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1f4a"/><stop offset=".55" stop-color="#15121f"/><stop offset="1" stop-color="#09090d"/></linearGradient><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7ad"/><stop offset=".5" stop-color="#f6bd4f"/><stop offset="1" stop-color="#ea7a30"/></linearGradient></defs><rect width="64" height="64" rx="14.4" fill="url(#b)"/><circle cx="32" cy="32" r="18.56" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="5.44"/><path d="M46.22 20.07A18.56 18.56 0 1 0 46.22 43.93" fill="none" stroke="url(#a)" stroke-width="5.44" stroke-linecap="round"/><path d="M40.13 32 27.97 24.96v14.08z" fill="#fff4df" stroke="#fff4df" stroke-width="3.2" stroke-linejoin="round"/></svg>`;

const CSS = `
/* Our own page footer. Defining margin boxes also turns off the browser's header and footer (URL, date, its page
   numbers) in Chrome and Edge 131+; other browsers keep theirs unless "Headers and footers" is unticked. */
@page {
  size: A4;
  margin: 14mm 14mm 18mm;
  @bottom-left { content: "Cue · your personal data"; font: 8pt system-ui, sans-serif; color: #8a8797; }
  @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt system-ui, sans-serif; color: #8a8797; }
  @top-left { content: none; } @top-center { content: none; } @top-right { content: none; }
  @bottom-center { content: none; }
}
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; padding: 32px; font: 10pt/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: #17151f; background: #fff; }
@media print { body { padding: 0; } }
header { display: flex; align-items: center; gap: 14px; padding-bottom: 18px; border-bottom: 3px solid #f2b84b; }
.logo { width: 44px; height: 44px; flex: none; }
.brand { font-size: 20pt; font-weight: 700; letter-spacing: -0.02em; line-height: 1; }
.sub { color: #6b6878; font-size: 9.5pt; margin-top: 4px; }
.when { margin-inline-start: auto; text-align: end; color: #6b6878; font-size: 9pt; }
.when strong { display: block; color: #17151f; font-size: 10pt; }
.lead { color: #4a4757; margin: 16px 0 0; }
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 18px 0 4px; }
.stat { border: 1px solid #ebe8f2; border-radius: 10px; padding: 10px 12px; background: #faf9fc; }
.stat b { display: block; font-size: 16pt; line-height: 1.1; }
.stat span { color: #6b6878; font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.06em; }
h2 { display: flex; align-items: baseline; gap: 8px; font-size: 13pt; margin: 28px 0 10px; padding-bottom: 6px; border-bottom: 1px solid #ebe8f2; break-after: avoid; }
h2 small { color: #8a8797; font-size: 9pt; font-weight: 500; }
h3 { font-size: 11pt; margin: 18px 0 2px; break-after: avoid; }
.meta { color: #6b6878; font-size: 8.5pt; margin: 0 0 8px; }
.none { color: #8a8797; font-style: italic; margin: 0; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 20px; margin: 0; }
dt { color: #6b6878; } dd { margin: 0; font-weight: 500; }
table { width: 100%; border-collapse: collapse; font-size: 9pt; }
thead { display: table-header-group; }
th { text-align: start; font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.06em; color: #6b6878; font-weight: 600; padding: 6px 8px; border-bottom: 1.5px solid #d9d5e3; }
td { text-align: start; padding: 6px 8px; border-bottom: 1px solid #efedf4; vertical-align: top; white-space: pre-line; overflow-wrap: anywhere; }
tbody tr:nth-child(even) td { background: #fbfafd; }
tr { break-inside: avoid; }
.num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.pill { display: inline-block; padding: 1px 8px; border-radius: 999px; font-size: 8pt; font-weight: 600; white-space: nowrap; }
.want { background: #eef0f7; color: #45506e; } .watching { background: #fdf1d8; color: #8a5a00; }
.finished { background: #e3f6de; color: #2f6b22; } .dropped { background: #f3eaea; color: #7a3b3b; }
.love { background: #fdf1d8; color: #8a5a00; } .hate { background: #fde4e1; color: #a2302a; }
footer { margin-top: 32px; padding-top: 10px; border-top: 1px solid #ebe8f2; color: #8a8797; font-size: 8pt; }
`;

/** A printable HTML page of someone's Cue data; the browser's "Save as PDF" turns it into their copy. Every value is escaped. */
export function dataReportHtml(d: Data): string {
  const cell = (c: unknown) => (typeof c === "object" && c && "html" in c ? `<td>${(c as { html: string }).html}</td>` : `<td>${esc(c)}</td>`);
  const table = (head: string[], body: unknown[][]) =>
    body.length
      ? `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map(cell).join("")}</tr>`).join("")}</tbody></table>`
      : `<p class="none">Nothing here.</p>`;
  // Trusted markup for a cell: only fixed class names and already-escaped text go in.
  const pill = (cls: string, text: string) => ({ html: `<span class="pill ${esc(cls)}">${esc(text)}</span>` });
  const num = (text: unknown) => ({ html: `<span class="num">${esc(text)}</span>` });

  const shows = d.lists.reduce((n, l) => n + l.shows.length, 0);
  const lists = d.lists
    .map((l) => {
      const shared = l.visibility === "private" ? "Private" : `Shared (${l.access === "edit" ? "can edit" : "view only"})`;
      const settings = [l.sharing.showProgress && "progress", l.sharing.showRatings && "ratings", l.sharing.includeDropped && "dropped shows"].filter(Boolean);
      return `<h3>${esc(l.name)}</h3>
<p class="meta">${esc(shared)} · ${esc(plural(l.members, "member"))} · created ${esc(day(l.createdAt))}${l.visibility === "private" ? "" : ` · shows ${esc(settings.join(", ") || "titles only")}`}</p>
${table(
  ["Title", "Type", "Status", "Progress", "Rating", "Updated"],
  l.shows.map((s) => {
    const tv = "type" in s && s.type === "tv";
    return [
      s.title,
      "type" in s ? (tv ? "Series" : "Film") : "",
      pill(s.status, STATUS[s.status] ?? s.status),
      num(tv && s.status !== "want" ? `S${s.season} · E${s.episode}` : "—"),
      num(s.rating ? `${s.rating}/10` : "—"),
      num(day(s.updatedAt)),
    ];
  }),
)}`;
    })
    .join("");

  const exported = new Date(d.exportedAt).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cue data, ${esc(day(d.exportedAt))}</title><style>${CSS}</style></head><body>
<header>${LOGO}<div><div class="brand">Cue</div><div class="sub">Your personal data</div></div>
<div class="when"><strong>${esc(d.account.name ?? d.account.email ?? "Your account")}</strong>Exported ${esc(exported)}</div></header>
<p class="lead">Everything Cue stores about you. Passwords, sign-in sessions and the secret parts of share links are left out on purpose.</p>
<div class="stats">
  <div class="stat"><b>${d.lists.length}</b><span>${d.lists.length === 1 ? "List" : "Lists"}</span></div>
  <div class="stat"><b>${shows}</b><span>Saved titles</span></div>
  <div class="stat"><b>${d.reviews.length}</b><span>${d.reviews.length === 1 ? "Review" : "Reviews"}</span></div>
  <div class="stat"><b>${d.followedLists.length}</b><span>Followed lists</span></div>
</div>
<h2>Account</h2>
<dl><dt>Name</dt><dd>${esc(d.account.name ?? "—")}</dd><dt>Email</dt><dd>${esc(d.account.email ?? "—")}</dd>
<dt>Member since</dt><dd>${esc(day(d.account.createdAt))}</dd><dt>Signs in with</dt><dd>${esc(d.account.signInMethods.map((m) => (m === "password" ? "Email and password" : m[0].toUpperCase() + m.slice(1))).join(", ") || "—")}</dd>
<dt>Public Wrapped link</dt><dd>${d.wrappedLinkOn ? "On" : "Off"}</dd>
<dt>Devices with notifications</dt><dd>${d.notificationDevices}</dd></dl>
<h2>Your lists <small>${esc(plural(d.lists.length, "list"))} · ${esc(plural(shows, "title"))}</small></h2>${lists || `<p class="none">Nothing here.</p>`}
<h2>Lists you follow <small>${esc(plural(d.followedLists.length, "list"))}</small></h2>${table(["List", "Owner", "Followed"], d.followedLists.map((f) => [f.name, f.owner ?? "—", num(day(f.followedAt))]))}
<h2>Your reviews <small>${esc(plural(d.reviews.length, "review"))}</small></h2>${table(["Title", "Verdict", "Review", "Updated"], d.reviews.map((r) => [r.title, pill(r.verdict, r.verdict === "love" ? "Loved it" : "Hated it"), r.text, num(day(r.updatedAt))]))}
<footer>Cue · a copy of your data under the GDPR (Art. 15). Questions: domemdev+cuesupport@gmail.com</footer>
</body></html>`;
}
