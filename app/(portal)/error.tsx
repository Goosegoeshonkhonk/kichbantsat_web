"use client";

import { RouteError } from "@/ui/RouteError";

export default function PortalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError area="staff" retry={retry} />;
}
