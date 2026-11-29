export type Role = "admin" | "page_duty" | "gm";

export type Principal = {
  staffId: string;
  name: string;
  active: boolean;
  roles: { role: Role; locationId: string | null }[];
};

/** Phase 0 actions; later phases add per-facility actions that read ctx.locationId. */
export type Action = "portal.enter" | "admin.enter";

export function authorize(p: Principal, action: Action, _ctx?: { locationId?: string }): boolean {
  if (!p.active) return false;
  switch (action) {
    case "portal.enter":
      return p.roles.length > 0;
    case "admin.enter":
      return p.roles.some((r) => r.role === "admin");
  }
}
