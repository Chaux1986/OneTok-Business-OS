import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { AttendanceRepository } from "../repositories/attendance.repository.js";
import type { LeaveRequestRepository } from "../repositories/leave-request.repository.js";
import type { PerformanceReviewRepository } from "../repositories/performance-review.repository.js";
import type { TrainingCourseRepository, EmployeeTrainingRepository } from "../repositories/training.repository.js";

export class HrReportService {
  constructor(
    private readonly employeeRepo: EmployeeRepository,
    private readonly attendanceRepo: AttendanceRepository,
    private readonly leaveRepo: LeaveRequestRepository,
    private readonly performanceRepo: PerformanceReviewRepository,
    private readonly courseRepo: TrainingCourseRepository,
    private readonly trainingRepo: EmployeeTrainingRepository,
  ) {}

  async getSummary(companyId: string) {
    const employees = await this.employeeRepo.findByCompanyId(companyId);
    const attendance = await this.attendanceRepo.findByCompanyId(companyId);
    const leaves = await this.leaveRepo.findByCompanyId(companyId);
    const reviews = await this.performanceRepo.findByCompanyId(companyId);
    const courses = await this.courseRepo.findByCompanyId(companyId);
    const trainings = await this.trainingRepo.findByCompanyId(companyId);

    const activeEmployees = employees.filter((e) => e.isActive).length;
    const today = new Date().toISOString().split("T")[0];
    const todayAttendance = attendance.filter((a) => a.date === today);
    const presentToday = todayAttendance.filter((a) => a.status === "present").length;
    const pendingLeaves = leaves.filter((l) => l.status === "pending").length;
    const avgRating = reviews.filter((r) => r.rating).reduce((sum, r) => sum + (r.rating || 0), 0) / (reviews.filter((r) => r.rating).length || 1);
    const completedTrainings = trainings.filter((t) => t.status === "completed").length;

    return {
      totalEmployees: employees.length,
      activeEmployees,
      presentToday,
      absentToday: activeEmployees - presentToday,
      attendanceRate: activeEmployees > 0 ? Math.round((presentToday / activeEmployees) * 100) : 0,
      pendingLeaves,
      totalReviews: reviews.length,
      averageRating: Math.round(avgRating * 10) / 10,
      totalCourses: courses.length,
      completedTrainings,
      enrollmentRate: courses.length > 0 ? Math.round((trainings.length / courses.length) * 100) : 0,
    };
  }
}
