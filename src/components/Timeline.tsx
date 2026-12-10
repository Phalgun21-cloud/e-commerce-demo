export function Timeline({ history }: { history: { to_status: string; at: string; note?: string | null }[] }) {
  return (
    <ol className="space-y-4 border-l border-line pl-5">
      {history.map((h, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
          <p className="text-sm font-medium capitalize">{h.to_status}</p>
          <p className="text-xs text-muted">{new Date(h.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}{h.note ? ` · ${h.note}` : ""}</p>
        </li>
      ))}
    </ol>
  );
}
