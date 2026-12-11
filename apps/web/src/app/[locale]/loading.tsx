import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";

/** Skeleton del landing: misma rejilla que la página real para evitar saltos de layout. */
export default function Loading() {
  return (
    <div className="container-grid gap-y-10 py-24" aria-busy="true" aria-live="polite">
      <div className="col-span-4 space-y-6 md:col-span-8 lg:col-span-7">
        <Skeleton className="h-6 w-56 rounded-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-4/5" />
        <Skeleton className="h-5 w-3/5" />
        <div className="flex gap-3"><Skeleton className="h-13 w-44" /><Skeleton className="h-13 w-40" /></div>
      </div>
      <div className="col-span-4 md:col-span-8 lg:col-span-5"><Skeleton className="h-72 w-full rounded-[var(--radius-lg)]" /></div>
      {[0, 1, 2].map((i) => <div key={i} className="col-span-4 lg:col-span-4"><CardSkeleton /></div>)}
    </div>
  );
}
