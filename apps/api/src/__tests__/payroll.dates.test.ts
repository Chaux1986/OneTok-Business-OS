import { describe, expect, test } from "bun:test";
import { EmployeeService } from "../modules/payroll/services/employee.service.js";
import { AttendanceService } from "../modules/payroll/services/attendance.service.js";
import { TimesheetService } from "../modules/payroll/services/timesheet.service.js";
import { EmployeeContractService } from "../modules/payroll/services/employee-contract.service.js";
import { PerformanceReviewService } from "../modules/payroll/services/performance-review.service.js";
import { JobPostingService, CandidateService } from "../modules/payroll/services/recruitment.service.js";
import { LoanService } from "../modules/payroll/services/loan.service.js";
import { AdvanceService } from "../modules/payroll/services/advance.service.js";
import { TrainingCourseService } from "../modules/payroll/services/training.service.js";
import { CreateEmployeeDto } from "../modules/payroll/dto/payroll.dto.js";
import { CreateAttendanceDto } from "../modules/payroll/dto/attendance.dto.js";
import { CreateTimesheetDto } from "../modules/payroll/dto/timesheet.dto.js";
import { CreateEmployeeContractDto } from "../modules/payroll/dto/employee-contract.dto.js";
import { CreateLoanDto } from "../modules/payroll/dto/loan.dto.js";
import { CreateAdvanceDto } from "../modules/payroll/dto/advance.dto.js";
import { CreateAllowanceDto } from "../modules/payroll/dto/allowance.dto.js";
import { CreateDeductionDto } from "../modules/payroll/dto/deduction.dto.js";
import { CreateTrainingCourseDto } from "../modules/payroll/dto/training.dto.js";
import { parsePartial } from "../modules/common/partial-parse.js";

const COMPANY = "c1";

function updateRecorder(rows: Array<{ id: string; companyId: string }>) {
  const received: { id: string; data: Record<string, unknown> }[] = [];
  const repo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    findByIdInCompany: async (id: string, companyId: string) => rows.find((r) => r.id === id && r.companyId === companyId) ?? null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ id, data });
      return data;
    },
  };
  const employeeRepo = {
    findById: async (id: string) => ({ id, companyId: COMPANY }),
  };
  return { received, repo, employeeRepo };
}

describe("payroll empty-string handling", () => {
  test("employee create normalizes empty optional fields", async () => {
    const { repo } = updateRecorder([{ id: "e1", companyId: COMPANY }]);
    const created = (await new EmployeeService(repo as never).create({
      companyId: COMPANY,
      employeeNumber: "EMP-1",
      firstName: "Alice",
      lastName: "A",
      email: "",
      dateOfBirth: "",
      startDate: "2025-01-01",
      department: "",
      employmentType: "full_time",
      baseSalary: "0",
      payFrequency: "monthly",
    })) as Record<string, unknown>;
    expect(created.email).toBeNull();
    expect(created.dateOfBirth).toBeNull();
    expect(created.department).toBeNull();
    expect(created.startDate).toBe("2025-01-01");
  });

  test("employee update normalizes empty strings and drops empty salary", async () => {
    const { repo, received } = updateRecorder([{ id: "e1", companyId: COMPANY }]);
    await new EmployeeService(repo as never).update("e1", { email: "", dateOfBirth: "", startDate: "", baseSalary: "" }, COMPANY);
    expect(received[0].data.email).toBeNull();
    expect(received[0].data.dateOfBirth).toBeNull();
    expect(received[0].data.startDate).toBeNull();
    expect(received[0].data.baseSalary).toBeUndefined();
  });

  test("attendance update normalizes empty date and times", async () => {
    const { repo, received, employeeRepo } = updateRecorder([{ id: "a1", companyId: COMPANY }]);
    await new AttendanceService(repo as never, employeeRepo as never).update("a1", { date: "", clockIn: "", clockOut: "", notes: "" }, COMPANY);
    expect(received[0].data.date).toBeNull();
    expect(received[0].data.clockIn).toBeNull();
    expect(received[0].data.clockOut).toBeNull();
    expect(received[0].data.notes).toBeNull();
  });

  test("timesheet update normalizes empty strings and drops empty hours", async () => {
    const { repo, received } = updateRecorder([{ id: "t1", companyId: COMPANY }]);
    await new TimesheetService(repo as never).update("t1", { date: "", startTime: "", endTime: "", description: "", projectId: "", totalHours: "" }, COMPANY);
    expect(received[0].data.date).toBeNull();
    expect(received[0].data.startTime).toBeNull();
    expect(received[0].data.endTime).toBeNull();
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.projectId).toBeNull();
    expect(received[0].data.totalHours).toBeUndefined();
  });

  test("employee contract update normalizes empty dates and drops empty salary", async () => {
    const { repo, received, employeeRepo } = updateRecorder([{ id: "c1", companyId: COMPANY }]);
    await new EmployeeContractService(repo as never, employeeRepo as never).update("c1", { startDate: "", endDate: "", probationEndDate: "", salary: "" }, COMPANY);
    expect(received[0].data.startDate).toBeNull();
    expect(received[0].data.endDate).toBeNull();
    expect(received[0].data.probationEndDate).toBeNull();
    expect(received[0].data.salary).toBeUndefined();
  });

  test("performance review update normalizes empty review date", async () => {
    const { repo, received } = updateRecorder([{ id: "p1", companyId: COMPANY }]);
    await new PerformanceReviewService(repo as never).update("p1", { reviewDate: "", reviewerId: "" }, COMPANY);
    expect(received[0].data.reviewDate).toBeNull();
    expect(received[0].data.reviewerId).toBeNull();
  });

  test("job posting update normalizes empty closing date", async () => {
    const { repo, received } = updateRecorder([{ id: "j1", companyId: COMPANY }]);
    await new JobPostingService(repo as never).update("j1", { closingDate: "", department: "" }, COMPANY);
    expect(received[0].data.closingDate).toBeNull();
    expect(received[0].data.department).toBeNull();
  });

  test("candidate update normalizes empty applied date and job posting", async () => {
    const { repo, received, employeeRepo } = updateRecorder([{ id: "c1", companyId: COMPANY }]);
    await new CandidateService(repo as never).update("c1", { appliedDate: "", jobPostingId: "", phone: "" }, COMPANY);
    expect(received[0].data.appliedDate).toBeNull();
    expect(received[0].data.jobPostingId).toBeNull();
    expect(received[0].data.phone).toBeNull();
  });

  test("loan update skips empty date fields and drops empty amounts", async () => {
    const { repo, received, employeeRepo } = updateRecorder([{ id: "l1", companyId: COMPANY }]);
    await new LoanService(repo as never, employeeRepo as never).update("l1", { startDate: "", endDate: "", principalAmount: "", notes: "" }, COMPANY);
    expect(received[0].data.startDate).toBeUndefined();
    expect(received[0].data.endDate).toBeUndefined();
    expect(received[0].data.principalAmount).toBeUndefined();
    expect(received[0].data.notes).toBeUndefined();
  });

  test("advance create normalizes empty repayment date", async () => {
    const { repo, employeeRepo } = updateRecorder([]);
    const created = (await new AdvanceService(repo as never, employeeRepo as never).create({
      employeeId: "e1",
      amount: "500",
      requestDate: "2025-03-01",
      repaymentDate: "",
      repaymentInstallments: "1",
      reason: "",
    }, COMPANY)) as Record<string, unknown>;
    expect(created.repaymentDate).toBeNull();
    expect(created.reason).toBeNull();
  });

  test("training course create normalizes empty cost", async () => {
    const { repo, employeeRepo } = updateRecorder([]);
    const created = (await new TrainingCourseService(repo as never).create({
      companyId: COMPANY,
      title: "Safety",
      cost: "",
      description: "",
    })) as Record<string, unknown>;
    expect(created.cost).toBeNull();
    expect(created.description).toBeNull();
  });
});

describe("payroll money-as-string contracts", () => {
  test("employee base salary rejects a numeric value", () => {
    expect(() => CreateEmployeeDto.parse({ employeeNumber: "E1", firstName: "A", lastName: "B", startDate: "2025-01-01", baseSalary: 5000 })).toThrow();
  });
  test("employee start date rejects an empty string", () => {
    expect(() => CreateEmployeeDto.parse({ employeeNumber: "E1", firstName: "A", lastName: "B", startDate: "" })).toThrow();
  });
  test("employee email tolerates an empty string", () => {
    expect(() => CreateEmployeeDto.parse({ employeeNumber: "E1", firstName: "A", lastName: "B", startDate: "2025-01-01", email: "" })).not.toThrow();
  });
  test("attendance date rejects an empty string", () => {
    expect(() => CreateAttendanceDto.parse({ employeeId: "11111111-1111-4111-8111-111111111111", date: "" })).toThrow();
  });
  test("timesheet date rejects an empty string", () => {
    expect(() => CreateTimesheetDto.parse({ employeeId: "11111111-1111-4111-8111-111111111111", date: "", totalHours: "8" })).toThrow();
  });
  test("timesheet tolerates an empty project id", () => {
    expect(() => CreateTimesheetDto.parse({ employeeId: "11111111-1111-4111-8111-111111111111", date: "2025-01-01", totalHours: "8", projectId: "" })).not.toThrow();
  });
  test("employee contract salary rejects a numeric value", () => {
    expect(() => CreateEmployeeContractDto.parse({ employeeId: "11111111-1111-4111-8111-111111111111", contractType: "permanent", startDate: "2025-01-01", salary: 2000 })).toThrow();
  });
  test("loan principal rejects a numeric value", () => {
    expect(() => CreateLoanDto.parse({ employeeId: "11111111-1111-4111-8111-111111111111", startDate: "2025-01-01", principalAmount: 1000 })).toThrow();
  });
  test("advance amount rejects a numeric value", () => {
    expect(() => CreateAdvanceDto.parse({ employeeId: "11111111-1111-4111-8111-111111111111", requestDate: "2025-01-01", amount: 100 })).toThrow();
  });
  test("allowance amount rejects a numeric value", () => {
    expect(() => CreateAllowanceDto.parse({ employeeId: "11111111-1111-4111-8111-111111111111", name: "Housing", amount: 100 })).toThrow();
  });
  test("deduction amount rejects a numeric value", () => {
    expect(() => CreateDeductionDto.parse({ employeeId: "11111111-1111-4111-8111-111111111111", name: "Union", amount: 20 })).toThrow();
  });
  test("training course cost rejects a numeric value", () => {
    expect(() => CreateTrainingCourseDto.parse({ title: "Safety", cost: 50 })).toThrow();
  });
});

describe("payroll partial-update defaults", () => {
  test("allowance partial update does not inject defaults", () => {
    const body = parsePartial(CreateAllowanceDto.partial(), { name: "Housing" });
    expect(body.type).toBeUndefined();
    expect(body.amount).toBeUndefined();
    expect(body.frequency).toBeUndefined();
    expect(body.isTaxable).toBeUndefined();
  });
  test("loan partial update does not inject defaults", () => {
    const body = parsePartial(CreateLoanDto.partial(), { notes: "x" });
    expect(body.loanType).toBeUndefined();
    expect(body.principalAmount).toBeUndefined();
    expect(body.installmentAmount).toBeUndefined();
    expect(body.totalInstallments).toBeUndefined();
  });
});
