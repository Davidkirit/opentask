import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { DiscoverPage } from "./view";

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap py-12"><Skeleton className="h-64" /></div>}>
      <DiscoverPage />
    </Suspense>
  );
}
