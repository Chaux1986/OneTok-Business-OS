import {
  db,
  permissions,
} from "@onetok/db";

import {
  eq,
  inArray,
} from "drizzle-orm";


export class PermissionRepository {


  async findById(
    id: string,
  ) {

    const [permission] =
      await db
        .select()
        .from(permissions)
        .where(
          eq(
            permissions.id,
            id,
          ),
        )
        .limit(1);


    return permission ?? null;

  }



  async findByName(
    name: string,
  ) {

    const [permission] =
      await db
        .select()
        .from(permissions)
        .where(
          eq(
            permissions.name,
            name,
          ),
        )
        .limit(1);


    return permission ?? null;

  }



  async findAll() {

    return db
      .select()
      .from(permissions);

  }



  async findByIds(
    ids: string[],
  ) {

    if (ids.length === 0) {

      return [];

    }

    return db
      .select()
      .from(permissions)
      .where(
        inArray(
          permissions.id,
          ids,
        ),
      );

  }



  async create(
    data: typeof permissions.$inferInsert,
  ) {

    const [permission] =
      await db
        .insert(permissions)
        .values(data)
        .returning();


    return permission;

  }



  async delete(
    id: string,
  ) {

    await db
      .delete(permissions)
      .where(
        eq(
          permissions.id,
          id,
        ),
      );

  }


}
