"use client";

import { useEffect } from "react";
import { captureSentryException } from "@/lib/sentry/browser";
import { RouteError } from "@/ui/RouteError";

export default function GuestError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    captureSentryException(error);
  }, [error]);

  return <RouteError area="guest" retry={retry} />;
}
