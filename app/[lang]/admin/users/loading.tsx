import { cardCls, Skel } from "@/components/dash/ui";

/** Skeleton while a dashboard page streams in. */
export default function DashLoading() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className={`${cardCls} flex items-center gap-4`}>
        <Skel className="size-16" />
        <div className="flex-1 space-y-2">
          <Skel className="h-3 w-24" />
          <Skel className="h-5 w-48" />
        </div>
      </div>
      <div className={`${cardCls} space-y-3`}>
        <Skel className="h-4 w-32" />
        <Skel className="h-12 w-full" />
        <Skel className="h-12 w-full" />
      </div>
    </div>
  );
}
