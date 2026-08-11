import {
  db,
  branches,
  roles,
  permissions,
  rolePermissions,
  userRoles,
} from "@onetok/db";

import {
  eq,
  and,
} from "drizzle-orm";

type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];

const MEMBER_DENIED_PREFIXES = [
  "roles.",
  "permissions.",
  "api_keys.",
  "security_policies.",
  "security_incidents.",
  "security_events.",
  "access_requests.",
  "login_sessions.",
  "system_settings.",
  "settings.update",
  "backup_jobs.",
  "scheduled_tasks.",
  "integration_providers.",
  "integration_credentials.",
  "webhook_endpoints.",
  "subscription_plans.",
  "subscriptions.",
  "billing_invoices.",
  "usage_records.",
  "payments.",
  "company.update",
  "user_activity_logs.",
  "users.invite",
  "users.assign_role",
  "users.remove_role",
] as const;

export function memberPermissionNames(
  allNames: string[],
) {
  return allNames.filter(
    (name) =>
      !MEMBER_DENIED_PREFIXES.some(
        (prefix) =>
          name.startsWith(prefix),
      ),
  );
}

export async function getOrCreateDefaultBranch(
  tx: Tx,
  companyId: string,
) {
  const [headOffice] =
    await tx
      .select()
      .from(branches)
      .where(
        and(
          eq(
            branches.companyId,
            companyId,
          ),
          eq(
            branches.isHeadOffice,
            true,
          ),
        ),
      )
      .limit(1);

  if (headOffice) {
    return headOffice;
  }

  const [anyBranch] =
    await tx
      .select()
      .from(branches)
      .where(
        eq(
          branches.companyId,
          companyId,
        ),
      )
      .limit(1);

  if (anyBranch) {
    return anyBranch;
  }

  const [created] =
    await tx
      .insert(branches)
      .values({
        companyId,
        name: "Head Office",
        code: "HQ",
        isHeadOffice: true,
        isActive: true,
      })
      .returning();

  return created;
}

export async function getOrCreateRole(
  tx: Tx,
  companyId: string,
  name: string,
  description: string,
  permissionNames?: string[],
) {
  const [existing] =
    await tx
      .select()
      .from(roles)
      .where(
        and(
          eq(
            roles.companyId,
            companyId,
          ),
          eq(
            roles.name,
            name,
          ),
        ),
      )
      .limit(1);

  if (existing) {
    return existing;
  }

  const [created] =
    await tx
      .insert(roles)
      .values({
        companyId,
        name,
        description,
      })
      .returning();

  let available =
    await tx
      .select()
      .from(permissions);

  if (permissionNames) {
    const allowed =
      new Set(
        permissionNames,
      );

    available =
      available.filter(
        (p) =>
          allowed.has(p.name),
      );
  }

  if (available.length > 0) {
    await tx
      .insert(rolePermissions)
      .values(
        available.map(
          (p) => ({
            roleId:
              created.id,
            permissionId:
              p.id,
          }),
        ),
      );
  }

  return created;
}

export async function assignRoleToUser(
  tx: Tx,
  userId: string,
  roleId: string,
) {
  await tx
    .insert(userRoles)
    .values({
      userId,
      roleId,
    });
}
