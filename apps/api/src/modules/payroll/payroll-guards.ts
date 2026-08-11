import { NotFoundError } from "@onetok/shared";
import type { EmployeeRepository } from "./repositories/employee.repository.js";

export async function assertEmployeeInCompany(
  repo: EmployeeRepository,
  employeeId: string,
  companyId: string,
) {
  const employee = await repo.findById(employeeId);
  if (!employee || employee.companyId !== companyId) {
    throw new NotFoundError("Employee not found");
  }
  return employee;
}
