import { PERMISSION_GROUPS } from "@/lib/admin-permission-labels";
import type { AdminPermission } from "@/generated/prisma/enums";

/** Renders every AdminPermission as a checkbox named "permissions",
 * grouped under headings — a plain (non-"use client") set of inputs so
 * it works inside any surrounding <form>, no client state needed since
 * the browser's own checkbox state is exactly what FormData reads. */
export function PermissionChecklist({
  defaultChecked,
}: {
  defaultChecked: AdminPermission[];
}) {
  const checkedSet = new Set(defaultChecked);

  return (
    <div className="flex flex-col gap-4">
      {PERMISSION_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {group.label}
          </p>
          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2 text-sm text-card-foreground"
              >
                <input
                  type="checkbox"
                  name="permissions"
                  value={item.key}
                  defaultChecked={checkedSet.has(item.key)}
                  className="size-4"
                />
                {item.label}
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
