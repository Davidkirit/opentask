import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { RecordPage } from "./view";

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap py-12 [&>*]:max-w-3xl"><Skeleton className="h-64" /></div>}>
      <RecordPage />
    </Suspense>
  );
}
