import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="container-grid gap-y-5 py-24" aria-busy="true">
      <div className="col-span-4 space-y-5 md:col-span-8 lg:col-span-8">
        <div className="flex gap-2"><Skeleton className="h-5 w-20 rounded-full" /><Skeleton className="h-5 w-16 rounded-full" /></div>
        <Skeleton className="h-14 w-full" /><Skeleton className="h-14 w-3/4" /><Skeleton className="h-6 w-2/3" />
        <div className="space-y-3 pt-10">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className={i % 3 === 2 ? "h-4 w-2/3" : "h-4 w-full"} />)}</div>
      </div>
    </div>
  );
}
