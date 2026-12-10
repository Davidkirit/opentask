import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { ProfilePage } from "./view";

// The view reads the URL on the client; Suspense lets the shell prerender around it.
export default function Page() {
  return (
    <Suspense fallback={<div className="wrap py-12"><Skeleton className="h-40" /></div>}>
      <ProfilePage />
    </Suspense>
  );
}
