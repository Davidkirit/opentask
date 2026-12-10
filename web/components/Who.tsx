"use client";

import { useOpenTask } from "@/lib/store";
import { Addr } from "./ui";

// A person, shown by handle when they have set one.
export function Who({ address, className }: { address: string; className?: string }) {
  const { data } = useOpenTask();
  return <Addr address={address} handle={data?.profiles[address]?.handle} className={className} />;
}
