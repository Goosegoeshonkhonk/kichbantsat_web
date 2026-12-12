"use client";

import { RouteError } from "@/ui/RouteError";

export default function GuestError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError area="guest" retry={retry} />;
}
