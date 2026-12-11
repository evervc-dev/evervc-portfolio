import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="container-grid gap-y-6 py-24" aria-busy="true">
      <div className="col-span-full mb-6 space-y-3"><Skeleton className="h-3 w-20" /><Skeleton className="h-14 w-1/2" /><Skeleton className="h-5 w-1/3" /></div>
      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="col-span-4 lg:col-span-4"><CardSkeleton /></div>)}
    </div>
  );
}
