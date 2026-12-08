import { CardsSkeleton, PageSkeleton } from "@/components/ui/skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div><div className="mb-6 flex items-center justify-between"><Skeleton className="h-9 w-48" /></div><CardsSkeleton /><div className="mt-5"><PageSkeleton rows={4} toolbar={false} /></div></div>;
}
