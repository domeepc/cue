import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { img } from "../lib/format";
import { useEntriesByShow, useRowScroll } from "../lib/hooks";
import { Icon } from "./icons";
import { PosterCard } from "./PosterCard";

const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 ? words[words.length - 1] : ""].map((w) => [...w][0] ?? "").join("").toUpperCase();
};

/** The show page's "Actors" and "You may like" rows. Each is left out when TMDB has nothing for it. */
export function ShowExtras({ show }: { show: Doc<"shows"> }) {
  const extras = useQuery(api.tmdb.extras, { id: show._id });
  const byShow = useEntriesByShow();
  if (!extras) return null;
  return (
    <>
      {extras.cast.length > 0 && (
        <Row id="actors-title" title="Actors">
          {extras.cast.map((a) => (
            <li key={a.id} className="w-24 shrink-0 snap-start text-center sm:w-32">
              {/* The initials sit under the photo, so they show when there's none or it fails to load. */}
              <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-full bg-raised ring-1 ring-line-2">
                <span aria-hidden className="font-display text-2xl font-semibold text-ink-3 sm:text-3xl">
                  {initials(a.name)}
                </span>
                {a.photoPath && (
                  // TMDB portraits are 2:3 with the face in the upper part, so the circle is cut from there.
                  <img src={img(a.photoPath, "w185")} alt="" width={185} height={278} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-[50%_20%]" />
                )}
              </span>
              <p className="mt-3 break-words text-sm font-semibold leading-snug">{a.name}</p>
              {a.character && <p className="mt-0.5 line-clamp-2 break-words text-xs text-ink-3">{a.character}</p>}
            </li>
          ))}
        </Row>
      )}
      {extras.similar.length > 0 && (
        <Row id="similar-title" title="You may like" note={`Similar to ${show.title}`}>
          {extras.similar.map((s) => (
            <li key={s._id} className="w-36 shrink-0 snap-start sm:w-48">
              <PosterCard show={s} inList={byShow.has(s._id)} eager={false} />
            </li>
          ))}
        </Row>
      )}
    </>
  );
}

/** A titled row that scrolls sideways: faded edges show there's more, arrows by the title help mouse users. */
function Row({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  const { row, left, right, update, scroll, maskImage } = useRowScroll<HTMLUListElement>(16);
  const arrow = "press flex size-10 items-center justify-center rounded-full border border-line-2 bg-raised text-ink-2 enabled:hover:border-accent/40 enabled:hover:text-ink disabled:opacity-40";
  return (
    <section aria-labelledby={id} className="mx-auto max-w-[1360px] gutter pb-12">
      <div className="relative z-10 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id={id} className="font-display text-2xl font-semibold tracking-[-0.02em]">
            {title}
          </h2>
          {note && <p className="mt-1 truncate text-sm text-ink-2">{note}</p>}
        </div>
        {/* Keyboard users scroll the focused row with the arrow keys, so these are mouse-only. */}
        {(left || right) && (
          <div aria-hidden className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" tabIndex={-1} disabled={!left} onClick={() => scroll(-1)} className={arrow}>
              <Icon name="chevronDown" size={18} className="rotate-90" />
            </button>
            <button type="button" tabIndex={-1} disabled={!right} onClick={() => scroll(1)} className={arrow}>
              <Icon name="chevronDown" size={18} className="-rotate-90" />
            </button>
          </div>
        )}
      </div>
      {/* The cards' hover glow reaches ~50px and a scroller clips it, so there's room for it, taken back with negative margins.
          The top room lies under the header, which is raised to keep its arrows clickable. */}
      <ul
        ref={row}
        onScroll={update}
        tabIndex={0}
        aria-labelledby={id}
        className="-mx-4 -mt-9 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 pt-14 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:gap-5 sm:px-8 [&::-webkit-scrollbar]:hidden"
        style={{ maskImage }}
      >
        {children}
      </ul>
    </section>
  );
}
