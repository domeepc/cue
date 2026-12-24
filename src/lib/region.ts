import { useSyncExternalStore } from "react";

// Countries TMDB has streaming data for (GET /watch/providers/regions, 139 on 2026-12-01).
// shortcut: hardcoded; refresh from that endpoint if TMDB adds countries.
export const REGIONS =
  "AD AE AG AL AO AR AT AU AZ BA BB BE BF BG BH BM BO BR BS BY BZ CA CD CH CI CL CM CO CR CU CV CY CZ DE DK DO DZ EC EE EG ES FI FJ FR GB GF GH GI GP GQ GR GT GY HK HN HR HU ID IE IL IN IQ IS IT JM JO JP KE KR KW LB LC LI LT LU LV LY MA MC MD ME MG MK ML MT MU MW MX MY MZ NE NG NI NL NO NZ OM PA PE PF PG PH PK PL PS PT PY QA RO RS RU SA SC SE SG SI SK SM SN SV TC TD TH TN TR TT TW TZ UA UG US UY VA VE XK YE ZA ZM ZW".split(
    " ",
  );

const names = new Intl.DisplayNames(["en"], { type: "region" });
export const regionName = (code: string) => names.of(code) ?? code;

// The countries above whose English name takes "the" in a sentence.
const THE = ["AE", "BS", "DO", "GB", "NL", "PH", "PS", "TC", "US"];
/** The name as it reads after "in": "the United States", "Croatia". */
export const countryName = (code: string) => (THE.includes(code) ? "the " : "") + regionName(code);

const KEY = "cue:region";
let memory: string | undefined; // used when storage is blocked (private mode, disabled site data)
const listeners = new Set<() => void>();

/** First browser language that names a supported country (en-GB → GB, hr → HR); Croatia otherwise. */
function guess() {
  for (const lang of navigator.languages ?? [navigator.language]) {
    try {
      const r = new Intl.Locale(lang).maximize().region;
      if (r && REGIONS.includes(r)) return r;
    } catch {
      // malformed language tag: try the next one
    }
  }
  return "HR";
}

function read() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && REGIONS.includes(saved)) return saved;
  } catch {
    // storage blocked
  }
  return memory ?? (memory = guess());
}

export function setRegion(code: string) {
  if (!REGIONS.includes(code)) return;
  memory = code;
  try {
    localStorage.setItem(KEY, code);
  } catch {
    // storage blocked: the choice lasts for this visit
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb); // another tab changed it
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** The viewer's country for "where to watch", remembered in localStorage. */
export const useRegion = () => useSyncExternalStore(subscribe, read);
