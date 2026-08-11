import {
  db,
  rolePermissions,
} from "@onetok/db";

import {
  eq,
  and,
} from "drizzle-orm";


export class RolePermissionRepository {


  async findByRoleId(
    roleId: string,
  ) {

    return db
      .select()
      .from(rolePermissions)
      .where(
        eq(
          rolePermissions.roleId,
          roleId,
        ),
      );

  }



  async assign(
    roleId: string,
    permissionId: string,
  ) {

    const [rolePermission] =
      await db
        .insert(rolePermissions)
        .values({
          roleId,
          permissionId,
        })
        .returning();


    return rolePermission;

  }



  async remove(
    roleId: string,
    permissionId: string,
  ) {

    await db
      .delete(rolePermissions)
      .where(
        and(
          eq(
            rolePermissions.roleId,
            roleId,
          ),
          eq(
            rolePermissions.permissionId,
            permissionId,
          ),
        ),
      );

  }



  async isAssigned(
    roleId: string,
    permissionId: string,
  ) {

    const [result] =
      await db
        .select()
        .from(rolePermissions)
        .where(
          and(
            eq(
              rolePermissions.roleId,
              roleId,
            ),
            eq(
              rolePermissions.permissionId,
              permissionId,
            ),
          ),
        )
        .limit(1);


    return !!result;

  }


}
