import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PostEditor } from "@/features/admin/post-editor";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<Skeleton className="h-[620px] w-full" />}>
      <PostEditor id={id === "new" ? null : id} />
    </Suspense>
  );
}
