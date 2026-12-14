/** Title with the typed text in bold, e.g. "the **off**ice". */
export function Highlight({ text, query }: { text: string; query: string }) {
  const at = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || at < 0) return <span className="block truncate text-sm text-ink-2">{text}</span>;
  return (
    <span className="block truncate text-sm text-ink-2">
      {text.slice(0, at)}
      <strong className="font-semibold text-ink">{text.slice(at, at + query.length)}</strong>
      {text.slice(at + query.length)}
    </span>
  );
}
