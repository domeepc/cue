import { useMutation, useQuery } from "convex/react";
import { m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { cn } from "../lib/format";
import { ConfirmDialog } from "./ConfirmDialog";
import { Icon } from "./icons";

type List = NonNullable<ReturnType<typeof useQuery<typeof api.lists.mine>>>[number];

const VISIBILITY = [
  { id: "private", label: "Only me", hint: "Nobody else can open it" },
  { id: "link", label: "Anyone with the link", hint: "Friends can join it, mark what they've watched, or save a copy" },
] as const;

const ACCESS = [
  { id: "view", label: "Can view", hint: "Only you add and remove shows" },
  { id: "edit", label: "Can edit", hint: "Anyone with the link adds and removes shows" },
] as const;

const SWITCHES = [
  { key: "showProgress", label: "Show episode progress" },
  { key: "showRatings", label: "Show my ratings" },
  { key: "includeDropped", label: "Include dropped shows" },
] as const;

export function SharePanel({ list, onClose }: { list: List; onClose: () => void }) {
  const setSharing = useMutation(api.lists.setSharing);
  const resetLink = useMutation(api.lists.resetLink);
  const [copied, setCopied] = useState(false);
  const url = `${location.origin}/l/${list.shareToken}`;
  const shared = list.visibility === "link";

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  // Below lg the panel opens under the whole list, off screen: bring it into view, and hand focus back on close.
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest" });
    return () => opener?.focus();
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      (document.getElementById("share-link") as HTMLInputElement | null)?.select();
    }
  };
  const confirmReset = useRef<HTMLDialogElement>(null);
  const onReset = () => confirmReset.current?.showModal();

  return (
    <m.aside
      ref={panel}
      tabIndex={-1}
      aria-labelledby="share-title"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      // scroll-mb: clear of the phone tab bar.
      className="panel flex scroll-mb-28 flex-col gap-5 rounded-3xl border border-line p-6 shadow-[0_30px_80px_rgba(0,0,0,0.45)] lg:sticky lg:top-24 lg:scroll-mb-0 lg:w-[380px] lg:shrink-0"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="share-title" className="min-w-0 truncate font-display text-[1.375rem] font-semibold tracking-[-0.02em]">
          Share “{list.name}”
        </h2>
        <button type="button" onClick={onClose} aria-label="Close sharing" className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-line text-ink hover:bg-line-2">
          <Icon name="close" size={20} />
        </button>
      </div>

      <div role="radiogroup" aria-label="Who can see it" className="flex flex-col gap-2">
        {VISIBILITY.map((v) => {
          const on = list.visibility === v.id;
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setSharing({ listId: list._id, visibility: v.id })}
              className={cn("press flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left", on ? "border-accent bg-hover" : "border-line-2 hover:bg-hover")}
            >
              <span className={cn("size-[18px] shrink-0 rounded-full", on ? "border-[5px] border-accent" : "border-2 border-[#4a4a55]")} aria-hidden />
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{v.label}</span>
                <span className="mt-0.5 text-xs text-ink-3">{v.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className={cn("flex flex-col gap-5 transition-opacity", !shared && "pointer-events-none opacity-40")} aria-disabled={!shared}>
        <div>
          <label htmlFor="share-link" className="eyebrow mb-2 block">
            Link
          </label>
          <div className="flex gap-2">
            <input
              id="share-link"
              readOnly
              value={url}
              disabled={!shared}
              onFocus={(e) => e.currentTarget.select()}
              className="h-11 min-w-0 flex-1 rounded-xl border border-line-2 bg-sunk px-3 text-[0.8125rem] text-ink outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={copy}
              disabled={!shared}
              className="press flex h-11 min-w-24 items-center justify-center gap-1.5 rounded-xl bg-ink px-4 text-[0.8125rem] font-semibold text-bg"
            >
              <Icon name={copied ? "check" : "copy"} size={16} />
              <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>

        <div>
          <p id="access-label" className="eyebrow mb-2">
            People with the link
          </p>
          <div role="radiogroup" aria-labelledby="access-label" className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-sunk p-1">
            {ACCESS.map((a) => {
              const on = (list.access ?? "view") === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!shared}
                  onClick={() => setSharing({ listId: list._id, access: a.id })}
                  className={cn(
                    "press flex flex-col items-start rounded-xl px-3 py-2.5 text-left",
                    on ? "bg-raised ring-1 ring-inset ring-accent/40" : "hover:bg-hover",
                  )}
                >
                  <span className={cn("flex items-center gap-1.5 text-sm font-semibold", on ? "text-ink" : "text-ink-2")}>
                    <Icon name={a.id === "edit" ? "pen" : "list"} size={15} className={on ? "text-accent" : "text-ink-3"} />
                    {a.label}
                  </span>
                  <span className="mt-0.5 text-xs leading-snug text-ink-3">{a.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col border-t border-line pt-3">
          {SWITCHES.map((s) => {
            const on = list[s.key];
            return (
              <button
                key={s.key}
                type="button"
                role="switch"
                aria-checked={on}
                disabled={!shared}
                onClick={() => setSharing({ listId: list._id, [s.key]: !on })}
                className="flex min-h-11 items-center justify-between gap-3 py-1.5 text-left text-sm"
              >
                <span>{s.label}</span>
                <span className={cn("flex h-[26px] w-11 shrink-0 rounded-full p-[3px] transition-colors duration-200", on ? "justify-end bg-accent" : "justify-start bg-line-2")} aria-hidden>
                  <span className="size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.3)]" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className="flex items-center gap-2 text-[0.8125rem] text-ink-2">
            <Icon name="group" size={18} className="text-ink-3" />
            {list.followers === 0 ? "Nobody has joined yet" : `${list.followers} ${list.followers === 1 ? "person has" : "people have"} joined`}
          </span>
          <button
            type="button"
            onClick={onReset}
            disabled={!shared}
            className="press flex h-11 items-center gap-1.5 rounded-lg px-2 text-[0.8125rem] font-semibold text-danger hover:bg-danger/10"
          >
            <Icon name="refresh" size={16} /> Reset link
          </button>
        </div>
      </div>
      <ConfirmDialog
        dialog={confirmReset}
        title="Reset the link?"
        body="The current link stops working and people who joined lose access. You get a new link to share."
        action="Reset link"
        busyLabel="Resetting…"
        onConfirm={() => resetLink({ listId: list._id })}
      />
    </m.aside>
  );
}
