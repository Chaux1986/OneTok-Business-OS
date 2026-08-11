import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatCard } from "../components/index.js";

export function HrReportsPage() {
  const { data: summary, isLoading } = useQuery({
    queryKey: ["hr-reports"],
    queryFn: async () => { const { data } = await api.get("/hr-reports/summary"); return data.data; },
  });

  return (
    <div className="page-container">
      <PageHeaderV2 title="HR Reports" subtitle="Human resources overview" />
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="card p-4 h-24 animate-pulse bg-gray-100" />)}
        </div>
      ) : summary ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total Employees" value={String(summary.totalEmployees)} />
            <StatCard label="Active Employees" value={String(summary.activeEmployees)} />
            <StatCard label="Present Today" value={String(summary.presentToday)} />
            <StatCard label="Attendance Rate" value={`${summary.attendanceRate}%`} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Pending Leave Requests" value={String(summary.pendingLeaves)} />
            <StatCard label="Total Reviews" value={String(summary.totalReviews)} />
            <StatCard label="Avg Rating" value={String(summary.averageRating)} />
            <StatCard label="Training Courses" value={String(summary.totalCourses)} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-2 gap-4">
            <StatCard label="Completed Trainings" value={String(summary.completedTrainings)} />
            <StatCard label="Enrollment Rate" value={`${summary.enrollmentRate}%`} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
