import { useEffect, useSyncExternalStore } from "react";
import { useRegion } from "./region";

/**
 * Opt-in UI translations. English is the default and the source of every key;
 * a viewer can pick a language, or "auto" to follow their country for where to watch.
 * Missing keys in a translation fall back to English, so a partial dictionary is safe to ship.
 */
const en = {
  "nav.discover": "Discover",
  "nav.lists": "My lists",
  "nav.shared": "Shared",
  "nav.wrapped": "Wrapped",
  "nav.search": "Search",
  "search.placeholder": "Search shows and films",
  "search.drawerPlaceholder": "Shows and films",
  "search.hint": "Type a title, like “The Bear” or “Dune”.",
  "search.searching": "Searching…",
  "search.none": "Nothing found for “{q}”.",
  "type.series": "Series",
  "type.film": "Film",
  "region.label": "Country for where to watch",
  "lang.label": "Language",
  "lang.auto": "Match my country",
} as const;

export type Key = keyof typeof en;
type Dict = Partial<Record<Key, string>>;

const hr: Dict = {
  "nav.discover": "Otkrij",
  "nav.lists": "Moji popisi",
  "nav.shared": "Dijeljeno",
  "nav.wrapped": "Pregled godine",
  "nav.search": "Traži",
  "search.placeholder": "Traži serije i filmove",
  "search.drawerPlaceholder": "Serije i filmovi",
  "search.hint": "Upiši naslov, npr. „The Bear” ili „Dune”.",
  "search.searching": "Tražim…",
  "search.none": "Nema rezultata za „{q}”.",
  "type.series": "Serija",
  "type.film": "Film",
  "region.label": "Država za gledanje",
  "lang.label": "Jezik",
  "lang.auto": "Prema mojoj državi",
};

const de: Dict = {
  "nav.discover": "Entdecken",
  "nav.lists": "Meine Listen",
  "nav.shared": "Geteilt",
  "nav.wrapped": "Jahresrückblick",
  "nav.search": "Suche",
  "search.placeholder": "Serien und Filme suchen",
  "search.drawerPlaceholder": "Serien und Filme",
  "search.hint": "Gib einen Titel ein, z. B. „The Bear“ oder „Dune“.",
  "search.searching": "Suche läuft…",
  "search.none": "Nichts gefunden für „{q}“.",
  "type.series": "Serie",
  "type.film": "Film",
  "region.label": "Land für Streaming-Angebote",
  "lang.label": "Sprache",
  "lang.auto": "Wie mein Land",
};

const es: Dict = {
  "nav.discover": "Descubrir",
  "nav.lists": "Mis listas",
  "nav.shared": "Compartidas",
  "nav.wrapped": "Resumen",
  "nav.search": "Buscar",
  "search.placeholder": "Buscar series y películas",
  "search.drawerPlaceholder": "Series y películas",
  "search.hint": "Escribe un título, como «The Bear» o «Dune».",
  "search.searching": "Buscando…",
  "search.none": "No hay resultados para «{q}».",
  "type.series": "Serie",
  "type.film": "Película",
  "region.label": "País para dónde ver",
  "lang.label": "Idioma",
  "lang.auto": "Según mi país",
};

const fr: Dict = {
  "nav.discover": "Découvrir",
  "nav.lists": "Mes listes",
  "nav.shared": "Partagées",
  "nav.wrapped": "Bilan",
  "nav.search": "Rechercher",
  "search.placeholder": "Rechercher séries et films",
  "search.drawerPlaceholder": "Séries et films",
  "search.hint": "Tapez un titre, comme « The Bear » ou « Dune ».",
  "search.searching": "Recherche…",
  "search.none": "Aucun résultat pour « {q} ».",
  "type.series": "Série",
  "type.film": "Film",
  "region.label": "Pays pour où regarder",
  "lang.label": "Langue",
  "lang.auto": "Selon mon pays",
};

const DICTS: Record<string, Dict> = { en, hr, de, es, fr };
export const LANGS = Object.keys(DICTS);
/** Each language named in itself, for the picker. */
export const langName = (code: string) => new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;

export type LangSetting = "auto" | (typeof LANGS)[number];

/** Main language of a country, when we have a dictionary for it (BA/RS/ME share Croatian's closest match). */
const COUNTRY_LANG: Record<string, string> = {
  HR: "hr", BA: "hr",
  DE: "de", AT: "de", LI: "de", CH: "de",
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es", VE: "es", EC: "es", GT: "es", CU: "es", BO: "es",
  DO: "es", HN: "es", PY: "es", SV: "es", NI: "es", CR: "es", PA: "es", UY: "es", GQ: "es",
  FR: "fr", BE: "fr", LU: "fr", MC: "fr", SN: "fr", CI: "fr", ML: "fr", BF: "fr", NE: "fr", TD: "fr", CM: "fr",
  CD: "fr", MG: "fr", GF: "fr", GP: "fr", PF: "fr",
};

/** The language to show: an explicit choice wins, "auto" follows the country, English otherwise. */
export function resolveLang(setting: string | null | undefined, region: string) {
  if (setting && setting !== "auto" && DICTS[setting]) return setting;
  if (setting === "auto") return COUNTRY_LANG[region] ?? "en";
  return "en";
}

/** Looks up `key` in `lang`, falling back to English, and fills `{name}` placeholders. */
export function translate(lang: string, key: Key, vars?: Record<string, string | number>) {
  const s = DICTS[lang]?.[key] ?? en[key];
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

// Setting store, same shape as region.ts: localStorage with an in-memory fallback.
const KEY = "cue:lang";
let memory: string | undefined;
const listeners = new Set<() => void>();

function read(): string {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && (saved === "auto" || DICTS[saved])) return saved;
  } catch {
    // storage blocked
  }
  return memory ?? "en";
}

export function setLang(setting: string) {
  if (setting !== "auto" && !DICTS[setting]) return;
  memory = setting;
  try {
    localStorage.setItem(KEY, setting);
  } catch {
    // storage blocked: the choice lasts for this visit
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** The saved setting: "en" (default), "auto", or a language code. */
export const useLangSetting = () => useSyncExternalStore(subscribe, read);

/** The language in use, kept in sync with <html lang>. */
export function useLang() {
  const lang = resolveLang(useLangSetting(), useRegion());
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return lang;
}

/** `const t = useT(); t("nav.lists")` */
export function useT() {
  const lang = useLang();
  return (key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars);
}
