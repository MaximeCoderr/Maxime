import { Skeleton } from "@/components/skeleton";

export default function AppLoading() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-13 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)]/80 px-4">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="ml-auto h-6 w-24 rounded-full" />
      </div>
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-8 sm:px-6">
        <div className="flex items-center gap-3">
          <Skeleton className="size-7 rounded-xl" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="mt-4 space-y-2.5">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-[92%]" />
          <Skeleton className="h-3.5 w-[76%]" />
        </div>
        <div className="mt-6 space-y-2.5">
          <Skeleton className="h-3.5 w-[88%]" />
          <Skeleton className="h-3.5 w-[95%]" />
          <Skeleton className="h-3.5 w-[64%]" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl px-3 pb-4 sm:px-6">
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    </div>
  );
}
