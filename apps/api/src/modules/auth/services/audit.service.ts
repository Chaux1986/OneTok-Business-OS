import type {
  AuditLogRepository,
} from "../repositories/audit-log.repository.js";


export class AuditService {


  constructor(

    private readonly auditRepo:
      AuditLogRepository,

  ) {}



  async log(
    data: {
      companyId: string;
      userId?: string;
      action: string;
      entityType: string;
      entityId?: string;
      description?: string;
      metadata?: Record<string, unknown>;
      ipAddress?: string;
      userAgent?: string;
    },
  ) {

    return this.auditRepo.create({
      companyId: data.companyId,
      userId: data.userId || null,
      action: data.action,
      entityType: data.entityType,
      entityId: data.entityId || null,
      description: data.description || null,
      metadata: data.metadata || null,
      ipAddress: data.ipAddress || null,
      userAgent: data.userAgent || null,
    });

  }



  async listByCompany(
    companyId: string,
    page: number = 1,
    limit: number = 50,
  ) {

    const offset =
      (page - 1) * limit;


    const items =
      await this.auditRepo.findByCompanyId(
        companyId,
        limit,
        offset,
      );


    const total =
      await this.auditRepo.countByCompanyId(
        companyId,
      );


    return {
      items,
      total,
      page,
      limit,
      totalPages:
        total === 0
          ? 0
          : Math.ceil(
            total / limit,
          ),
    };

  }



  async listByUser(
    userId: string,
  ) {

    return this.auditRepo.findByUser(
      userId,
    );

  }


}
