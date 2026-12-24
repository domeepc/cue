import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { cn, img, timeAgo } from "../lib/format";
import { providerLink } from "../lib/providers";
import { countryName, useRegion } from "../lib/region";
import { RegionPicker } from "./RegionPicker";
import { Icon } from "./icons";

/** An error line with a way to recover from it. */
export function RetryError({ error, onRetry, className }: { error: string; onRetry: () => void; className?: string }) {
  return (
    <p role="alert" className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-danger", className)}>
      {error}
      <button type="button" onClick={onRetry} className="font-semibold text-ink underline underline-offset-2 hover:text-accent">
        Try again
      </button>
    </p>
  );
}

export function Providers({ show, error, onRetry }: { show: Doc<"shows">; error?: string; onRetry: () => void }) {
  const region = useRegion();
  const country = countryName(region);
  // Once details are fetched, a country TMDB lists nothing for simply has no services.
  const p = useQuery(api.tmdb.providers, { id: show._id, region }) ?? undefined; // null: not fetched yet
  return (
    <section aria-labelledby="where-title">
      <h2 id="where-title" className="section-title mb-3.5">
        Where to watch in {country}
      </h2>
      {!p && !error && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-busy="true" aria-label="Loading services">
          <div className="skeleton col-span-2 h-[82px] rounded-[22px] sm:col-span-3" />
          <div className="skeleton h-[124px] rounded-[22px]" />
          <div className="skeleton h-[124px] rounded-[22px]" />
          <div className="skeleton hidden h-[124px] rounded-[22px] sm:block" />
        </div>
      )}
      {!p && error && <RetryError error={error} onRetry={onRetry} />}
      {p && p.items.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-raised px-4 py-3 text-sm text-ink-2">
          <p>Not available to stream, rent or buy in {country} right now.</p>
          <RegionPicker />
        </div>
      )}
      {p && p.items.length > 0 && (
        // Bento: the first service (TMDB lists streaming before rent/buy) gets a wide tile, the rest share the grid.
        // Concentric corners, inner radius + padding = outer radius: logos 9px + 12px padding + 1px border = 22px tiles.
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {p.items.map((s, i) => {
            const link = providerLink(s.name, show.title, p.link);
            const featured = i === 0;
            const logo = (size: string) =>
              s.logoPath ? (
                <img src={img(s.logoPath, "w92")} alt="" width={56} height={56} loading="lazy" className={cn(size, "shrink-0 rounded-[9px]")} />
              ) : (
                <span className={cn(size, "shrink-0 rounded-[9px] bg-line")} aria-hidden />
              );
            const arrow = link && (
              <span className="flex items-center gap-1 text-[0.8125rem] font-semibold text-accent">
                {featured && (link.direct ? `Open ${s.name}` : "See options")}
                <Icon name="open" size={14} className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            );
            const body = featured ? (
              <>
                {logo("size-14")}
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="break-words text-base font-semibold">{s.name}</span>
                  <span className="text-xs text-ink-3">{s.kinds.join(" · ")}</span>
                </span>
                <span className="hidden sm:block">{arrow}</span>
              </>
            ) : (
              <>
                <span className="flex items-start justify-between gap-2">
                  {logo("size-10")}
                  {arrow}
                </span>
                <span className="mt-auto flex min-w-0 flex-col gap-0.5 pt-4">
                  <span className="break-words text-sm font-semibold">{s.name}</span>
                  <span className="break-words text-xs text-ink-3">{s.kinds.join(" · ")}</span>
                </span>
              </>
            );
            const cls = cn(
              "group flex h-full rounded-[22px] border border-line bg-raised p-3",
              featured ? "items-center gap-4" : "min-h-[124px] flex-col",
            );
            return (
              <li key={s.id} className={cn(featured && "col-span-2 sm:col-span-3")}>
                {link ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(cls, "press hover:border-line-2 hover:bg-hover")}
                  >
                    {body}
                    <span className="sr-only">{link.direct ? " (opens in a new tab)" : " (opens JustWatch in a new tab)"}</span>
                  </a>
                ) : (
                  <div className={cls}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-2.5 text-xs text-ink-3">
        Availability from JustWatch via TMDB{show.providersFetchedAt ? ` · checked ${timeAgo(show.providersFetchedAt)}` : ""}
        {p?.link && p.items.length > 0 && (
          <>
            {" · "}
            <a href={p.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
              all options and prices
            </a>
          </>
        )}
      </p>
    </section>
  );
}
