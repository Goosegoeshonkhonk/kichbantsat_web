import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireRole("admin.enter");
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
