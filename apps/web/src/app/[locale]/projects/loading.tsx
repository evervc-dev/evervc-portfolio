import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="container-grid gap-y-6 py-24" aria-busy="true">
      <div className="col-span-full mb-6 space-y-3"><Skeleton className="h-3 w-24" /><Skeleton className="h-10 w-2/3" /></div>
      {[0, 1, 2, 3].map((i) => <div key={i} className="col-span-4 lg:col-span-6"><CardSkeleton /></div>)}
    </div>
  );
}
