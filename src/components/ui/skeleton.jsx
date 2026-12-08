import { cn } from "@/lib/utils";

/** Grey pulsing placeholder shown while content loads. */
export function Skeleton({ className, ...props }) {
  return <div data-slot="skeleton" aria-hidden="true" className={cn("animate-pulse rounded-md bg-stone-200/80", className)} {...props} />;
}

/** Placeholder for a table: header bar plus rows. `widths` gives each column a different bar length so it looks like real data. */
export function TableSkeleton({ rows = 8, columns = 5, className }) {
  const widths = ["w-32", "w-24", "w-36", "w-20", "w-16", "w-24", "w-12"];
  return (
    <div role="status" aria-label="Loading" className={cn("min-h-0 flex-1 overflow-hidden", className)}>
      <div className="flex items-center gap-6 border-b border-stone-200 bg-stone-100 px-5 py-4">{Array.from({ length: columns }, (_, index) => <Skeleton key={index} className="h-3.5 w-20 bg-stone-300/70" />)}</div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex items-center gap-6 border-b border-stone-100 px-5 py-4">
          {Array.from({ length: columns }, (_, column) => <div key={column} className={cn("space-y-2", column === 0 ? "w-40" : "w-28")}><Skeleton className={cn("h-4", widths[(row + column) % widths.length])} />{column === 0 && <Skeleton className="h-3 w-24 bg-stone-200/60" />}</div>)}
        </div>
      ))}
    </div>
  );
}

/** Full-page placeholder: title, button, toolbar and table. */
export function PageSkeleton({ rows = 8, toolbar = true }) {
  return (
    <div role="status" aria-label="Loading page">
      <div className="mb-6 flex items-center justify-between gap-4"><Skeleton className="h-9 w-56" /><Skeleton className="h-11 w-40 rounded-lg" /></div>
      <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {toolbar && <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 p-4"><Skeleton className="h-10 w-72 rounded-lg" /><Skeleton className="h-10 w-40 rounded-lg" /><Skeleton className="h-10 w-48 rounded-lg" /><Skeleton className="h-10 w-56 rounded-lg" /></div>}
        <TableSkeleton rows={rows} />
      </section>
    </div>
  );
}

/** Placeholder for a row of summary cards. */
export function CardsSkeleton({ count = 4 }) {
  return <div role="status" aria-label="Loading" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: count }, (_, index) => <div key={index} className="rounded-2xl border border-stone-200 bg-white p-5"><Skeleton className="h-4 w-28" /><Skeleton className="mt-4 h-8 w-24" /><Skeleton className="mt-3 h-3 w-36" /></div>)}</div>;
}
