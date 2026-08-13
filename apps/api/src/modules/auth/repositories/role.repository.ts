import {
  db,
  roles,
  rolePermissions,
  permissions,
} from "@onetok/db";

import {
  eq,
  and,
} from "drizzle-orm";


export class RoleRepository {


  async findById(
    id: string,
  ) {

    const [role] =
      await db
        .select()
        .from(roles)
        .where(
          eq(
            roles.id,
            id,
          ),
        )
        .limit(1);


    return role ?? null;

  }


  async findByIdInCompany(
    id: string,
    companyId: string,
  ) {

    const [role] =
      await db
        .select()
        .from(roles)
        .where(
          and(
            eq(
              roles.id,
              id,
            ),
            eq(
              roles.companyId,
              companyId,
            ),
          ),
        )
        .limit(1);


    return role ?? null;

  }



  async findByCompanyId(
    companyId: string,
  ) {

    return db
      .select()
      .from(roles)
      .where(
        eq(
          roles.companyId,
          companyId,
        ),
      );

  }



  async findByNameAndCompany(
    name: string,
    companyId: string,
  ) {

    const [role] =
      await db
        .select()
        .from(roles)
        .where(
          and(
            eq(
              roles.name,
              name,
            ),
            eq(
              roles.companyId,
              companyId,
            ),
          ),
        )
        .limit(1);


    return role ?? null;

  }



  async create(
    data: typeof roles.$inferInsert,
  ) {

    const [role] =
      await db
        .insert(roles)
        .values(data)
        .returning();


    return role;

  }



  async update(
    id: string,
    data: Partial<typeof roles.$inferInsert>,
  ) {

    const [role] =
      await db
        .update(roles)
        .set(data)
        .where(
          eq(
            roles.id,
            id,
          ),
        )
        .returning();


    return role ?? null;

  }



  async delete(
    id: string,
  ) {

    await db
      .delete(roles)
      .where(
        eq(
          roles.id,
          id,
        ),
      );

  }



  async findByIdWithPermissions(
    id: string,
  ) {

    const result =
      await db
        .select({
          role: roles,
          permission: permissions,
        })
        .from(roles)
        .leftJoin(
          rolePermissions,
          eq(
            roles.id,
            rolePermissions.roleId,
          ),
        )
        .leftJoin(
          permissions,
          eq(
            rolePermissions.permissionId,
            permissions.id,
          ),
        )
        .where(
          eq(
            roles.id,
            id,
          ),
        );


    if (result.length === 0) {

      return null;

    }


    const role =
      result[0].role;


    const perms =
      result
        .map((r) => r.permission)
        .filter(
          Boolean,
        ) as typeof permissions.$inferSelect[];


    return {
      ...role,
      permissions: perms,
    };

  }


  async findByIdWithPermissionsInCompany(
    id: string,
    companyId: string,
  ) {

    const result =
      await db
        .select({
          role: roles,
          permission: permissions,
        })
        .from(roles)
        .leftJoin(
          rolePermissions,
          eq(
            roles.id,
            rolePermissions.roleId,
          ),
        )
        .leftJoin(
          permissions,
          eq(
            rolePermissions.permissionId,
            permissions.id,
          ),
        )
        .where(
          and(
            eq(
              roles.id,
              id,
            ),
            eq(
              roles.companyId,
              companyId,
            ),
          ),
        );


    if (result.length === 0) {

      return null;

    }


    const role =
      result[0].role;


    const perms =
      result
        .map((r) => r.permission)
        .filter(
          Boolean,
        ) as typeof permissions.$inferSelect[];


    return {
      ...role,
      permissions: perms,
    };

  }


}
