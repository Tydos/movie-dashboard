// Placeholder card shown while the fun fact is loading.
export function FunFactSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading fun fact"
      className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800"
    >
      <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
        Fun fact
      </h2>
      <div className="mt-3 flex animate-pulse flex-col gap-2">
        <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </section>
  );
}
