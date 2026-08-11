import {
  db,
  userRoles,
} from "@onetok/db";

import {
  eq,
  and,
} from "drizzle-orm";


export class UserRoleRepository {


  async findByUserId(
    userId: string,
  ) {

    return db
      .select()
      .from(userRoles)
      .where(
        eq(
          userRoles.userId,
          userId,
        ),
      );

  }



  async findByRoleId(
    roleId: string,
  ) {

    return db
      .select()
      .from(userRoles)
      .where(
        eq(
          userRoles.roleId,
          roleId,
        ),
      );

  }



  async assign(
    userId: string,
    roleId: string,
  ) {

    const [userRole] =
      await db
        .insert(userRoles)
        .values({
          userId,
          roleId,
        })
        .returning();


    return userRole;

  }



  async remove(
    userId: string,
    roleId: string,
  ) {

    await db
      .delete(userRoles)
      .where(
        and(
          eq(
            userRoles.userId,
            userId,
          ),
          eq(
            userRoles.roleId,
            roleId,
          ),
        ),
      );

  }



  async isAssigned(
    userId: string,
    roleId: string,
  ) {

    const [result] =
      await db
        .select()
        .from(userRoles)
        .where(
          and(
            eq(
              userRoles.userId,
              userId,
            ),
            eq(
              userRoles.roleId,
              roleId,
            ),
          ),
        )
        .limit(1);


    return !!result;

  }


}
