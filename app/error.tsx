"use client";

import { RouteError } from "@/ui/RouteError";

export default function AppError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError area="site" retry={retry} />;
}
