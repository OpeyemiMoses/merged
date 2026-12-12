import React from "react";
import { Card, Skeleton } from "@/components/ui/Primitives";

export default function AppRouteLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading page">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2.5">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
      </div>

      {/* Primary KPI / Blue Summary Skeleton */}
      <div className="merged-blue-band rounded-3xl p-6 sm:p-7">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2.5">
              <Skeleton variant="onBlue" className="h-3.5 w-28" />
              <Skeleton variant="onBlue" className="h-8 w-36" />
              <Skeleton variant="onBlue" className="h-3 w-32" />
            </div>
          ))}
        </div>
      </div>

      {/* 3-Card Content Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[0, 1, 2].map((i) => (
          <Card key={i} className="overflow-hidden">
            <div className="merged-card-top-wash px-6 py-5 flex items-center justify-between">
              <Skeleton className="w-16 h-16 rounded-full" />
              <div className="space-y-2 flex flex-col items-end">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3.5 w-28" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <Skeleton className="h-9 w-full rounded-xl" />
                <Skeleton className="h-9 w-full rounded-xl" />
                <Skeleton className="h-9 w-full rounded-xl" />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
