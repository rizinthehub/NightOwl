export function QuotaWarningBanner({ usageFraction }: { usageFraction: number }) {
  return (
    <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
      ⚠️ Storage usage at {Math.round(usageFraction * 100)}%. Consider exporting and purging old data.
    </div>
  );
}