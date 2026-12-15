"use client";

import { useEffect } from "react";
import { captureSentryException } from "@/lib/sentry/browser";
import { RouteError } from "@/ui/RouteError";

export default function PortalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    captureSentryException(error);
  }, [error]);

  return <RouteError area="staff" retry={retry} />;
}
