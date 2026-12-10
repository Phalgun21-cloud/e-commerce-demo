// Skeleton shown while filtered results load.
export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6" aria-busy="true" aria-label="Loading products">
      <div className="skeleton h-3 w-24" />
      <div className="skeleton mt-4 h-12 w-64" />
      <div className="mt-10 grid gap-8 lg:grid-cols-[230px_1fr]">
        <div className="hidden space-y-4 lg:block">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-11" />)}</div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:gap-x-6">
          {Array.from({ length: 6 }).map((_, i) => <div key={i}><div className="skeleton aspect-[4/5] rounded-sm" /><div className="skeleton mt-3 h-3 w-1/3" /><div className="skeleton mt-2 h-5 w-3/4" /></div>)}
        </div>
      </div>
    </div>
  );
}
