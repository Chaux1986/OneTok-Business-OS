import {
  db,
  auditLogs,
} from "@onetok/db";

import {
  eq,
  desc,
  sql,
} from "drizzle-orm";


export class AuditLogRepository {


  async create(
    data: typeof auditLogs.$inferInsert,
  ) {

    const [log] =
      await db
        .insert(auditLogs)
        .values(data)
        .returning();


    return log;

  }



  async findByCompanyId(
    companyId: string,
    limit: number = 50,
    offset: number = 0,
  ) {

    return db
      .select()
      .from(auditLogs)
      .where(
        eq(
          auditLogs.companyId,
          companyId,
        ),
      )
      .orderBy(
        desc(
          auditLogs.createdAt,
        ),
      )
      .limit(limit)
      .offset(offset);

  }



  async countByCompanyId(
    companyId: string,
  ) {

    const [row] =
      await db
        .select({
          count: sql<number>`count(*)`,
        })
        .from(auditLogs)
        .where(
          eq(
            auditLogs.companyId,
            companyId,
          ),
        );


    return Number(
      row?.count ?? 0,
    );

  }



  async findByUser(
    userId: string,
    limit: number = 50,
  ) {

    return db
      .select()
      .from(auditLogs)
      .where(
        eq(
          auditLogs.userId,
          userId,
        ),
      )
      .orderBy(
        desc(
          auditLogs.createdAt,
        ),
      )
      .limit(limit);

  }


}
