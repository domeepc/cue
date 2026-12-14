import { REGIONS, regionName, setRegion, useRegion } from "../lib/region";
import { Dropdown } from "./Dropdown";

const REGION_OPTIONS = REGIONS.map((c) => [c, regionName(c)] as const).sort((a, b) => a[1].localeCompare(b[1]));
// SVG flags from public/flags: flag emoji don't render in every browser (Brave, Chrome on Windows).
const Flag = (code: string) => (
  <img src={`/flags/${code}.svg`} alt="" width={20} height={14} loading="lazy" decoding="async" className="h-3.5 w-5 shrink-0 rounded-[3px] object-cover ring-1 ring-white/15" />
);

/** Country for "where to watch". Saved in this browser. */
export function RegionPicker() {
  const region = useRegion();
  return (
    <Dropdown
      label="Country for where to watch"
      value={region}
      onChange={(v) => v && setRegion(v)}
      options={REGION_OPTIONS}
      text={region}
      icon={Flag}
      highlight={false}
      glass
    />
  );
}
