import { useAuthActions } from "@convex-dev/auth/react";
import { useConvex, useConvexAuth, useQuery } from "convex/react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { useRequireSignIn } from "../lib/session";
import { cn } from "../lib/format";
import { usePush } from "../lib/push";
import { AvatarCircles } from "./magicui/avatar-circles";
import { DeleteAccountDialog } from "./DeleteAccount";
import { usePopMotion } from "./Dropdown";
import { Icon } from "./icons";
import { SwitchTrack } from "./SwitchTrack";

/** Sign in, or sign out for real accounts. */
export function Account() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const viewer = useQuery(api.users.viewer);
  const requireSignIn = useRequireSignIn();
  if (isLoading) return <span className="size-10 rounded-full bg-surface" aria-hidden />;
  // An anonymous session isn't an account: signing out of it would lose the lists, so offer sign-in instead.
  return isAuthenticated && viewer && !viewer.anonymous ? (
    <AccountMenu name={viewer.name ?? "You"} />
  ) : (
    <button
      type="button"
      onClick={() => requireSignIn()}
      // The one amber glass button in the bar, so it stands out from the dark glass around it.
      className="press frosted-accent flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-accent hover:bg-[rgb(130_88_12/0.7)]"
    >
      <Icon name="user" size={18} className="max-sm:hidden" />
      Sign in
    </button>
  );
}

/** Avatar button with a small menu: notifications, data copy, sign out, delete account. A disclosure, not role="menu", so Tab works normally. */
function AccountMenu({ name }: { name: string }) {
  const pop = usePopMotion();
  const { signOut } = useAuthActions();
  const root = useRef<HTMLDivElement>(null);
  const confirmDelete = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const convex = useConvex();
  const [exporting, setExporting] = useState<"busy" | "failed">();
  // A copy of everything Cue stores about you (GDPR) as a readable page; the print dialog saves it as a PDF.
  const download = async () => {
    // Open the tab inside the click, or popup blockers stop it once the data has loaded.
    const tab = window.open("", "_blank");
    if (!tab) return setExporting("failed");
    tab.document.title = "Preparing your Cue data…";
    setExporting("busy");
    try {
      const [data, { dataReportHtml }] = await Promise.all([convex.query(api.users.exportData, {}), import("../lib/dataReport")]);
      tab.document.open();
      tab.document.write(dataReportHtml(data));
      tab.document.close();
      tab.focus();
      tab.print();
      setExporting(undefined);
    } catch {
      tab.close();
      setExporting("failed");
    }
  };

  const push = usePush();
  // This device's alerts are about this account's shows: stop them before someone else uses it.
  const leave = async () => {
    if (push.on) await push.turnOff().catch((e) => console.warn("Couldn't turn off notifications:", e));
    await signOut();
  };
  const item = "press flex h-11 w-full items-center gap-3 rounded-[calc(16px-6px-1px)] px-3 text-sm hover:bg-white/[0.08]";
  const group = "mt-1.5 border-t border-white/10 pt-1.5";
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={`Account: ${name}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="press flex size-10 items-center justify-center rounded-full"
      >
        <AvatarCircles people={[{ name }]} size={36} ringClassName="ring-transparent" />
      </button>
      <AnimatePresence>
      {open && (
        // Same open/close motion as Dropdown's list.
        <m.div
          {...pop}
          style={{ transformOrigin: "top right" }}
          className="panel absolute right-0 top-full z-30 mt-2 w-64 rounded-2xl border border-white/10 bg-[rgb(22_22_28/0.8)] p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
        >
          <div className="flex items-center gap-3 px-3 py-2.5">
            <AvatarCircles people={[{ name }]} size={36} ringClassName="ring-transparent" />
            <p className="min-w-0 truncate text-sm font-semibold text-ink">{name}</p>
          </div>
          <div className={group}>
            <button type="button" role="switch" aria-checked={push.on} onClick={() => void push.toggle()} disabled={push.busy} className={cn(item, "text-ink disabled:opacity-60")}>
              <Icon name="bell" size={18} className="text-ink-2" />
              <span className="flex-1 text-left">Notifications</span>
              <SwitchTrack on={push.on} />
            </button>
            <button type="button" onClick={() => void download()} disabled={exporting === "busy"} className={cn(item, "text-ink disabled:opacity-60")}>
              <Icon name="download" size={18} className="text-ink-2" />
              {exporting === "busy" ? "Preparing…" : exporting === "failed" ? "Failed. Try again" : "My data (PDF)"}
            </button>
          </div>
          <div className={group}>
            <button type="button" onClick={() => void leave()} className={cn(item, "text-ink")}>
              <Icon name="logout" size={18} className="text-ink-2" />
              Sign out
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                confirmDelete.current?.showModal();
              }}
              className={cn(item, "text-danger")}
            >
              <Icon name="trash" size={18} />
              Delete account
            </button>
          </div>
        </m.div>
      )}
      </AnimatePresence>
      <DeleteAccountDialog dialog={confirmDelete} />
    </div>
  );
}
