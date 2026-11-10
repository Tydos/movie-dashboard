// Shows a fun fact about the user's favorite movie, or a friendly error.
import type { FunFactCardProps } from "@/types";

export function FunFactCard({ result }: FunFactCardProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
      <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
        Fun fact
      </h2>
      <p className="mt-2 leading-7">{result.ok ? result.text : result.message}</p>
    </section>
  );
}
