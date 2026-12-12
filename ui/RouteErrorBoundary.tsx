"use client";

import { catchError, type ErrorInfo } from "next/error";
import type { ReactNode } from "react";
import { RouteError } from "./RouteError";

type ErrorArea = "guest" | "staff" | "site";

const Boundary = catchError(
  ({ area }: { area: ErrorArea }, { retry }: ErrorInfo) => <RouteError area={area} retry={retry} />,
);

export function RouteErrorBoundary({ area = "site", children }: { area?: ErrorArea; children: ReactNode }) {
  return <Boundary area={area}>{children}</Boundary>;
}
