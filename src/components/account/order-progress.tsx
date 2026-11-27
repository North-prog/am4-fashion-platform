/** Horizontal stepper of the active workflow; terminal statuses are shown separately by the page. */
export function OrderProgress({ statuses, current }: { statuses: { key: string; label: string }[]; current: string }) {
  const idx = statuses.findIndex((s) => s.key === current);
  if (idx === -1 && !["waiting_measurements"].includes(current)) return null;
  const at = idx === -1 ? 0 : idx;
  return (
    <ol className="flex gap-1 overflow-x-auto pb-2" aria-label="Progress">
      {statuses.map((s, i) => (
        <li key={s.key} className="min-w-20 flex-1" aria-current={i === at ? "step" : undefined}>
          <span className={`block h-1 ${i <= at ? "bg-ink" : "bg-line"}`} />
          <span className={`mt-2 block text-[0.65rem] leading-tight ${i === at ? "text-ink font-semibold" : "text-muted"}`}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
