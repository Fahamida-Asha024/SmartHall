import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import {
  getHallComplaints,
  getAuthorityWorkOrders,
  getMaintenanceStaff,
} from "../../api/hallAuthorityApi";

const COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#f59e0b",
  "#ef4444",
  "#10b981",
  "#a855f7",
];

const ACTIVE_STATUSES = ["Assigned", "In Progress", "Reopened"];
const COMPLETED_STATUSES = ["Resolved", "Closed"];

function getArray(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.rows)) return response.rows;
  if (Array.isArray(response?.complaints)) return response.complaints;
  return [];
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function StatBlock({ label, value, suffix = "", description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">
        {value}{suffix}
      </p>
      {description && (
        <p className="mt-1 text-xs text-slate-400">{description}</p>
      )}
    </div>
  );
}

function ChartCard({ title, children, empty }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-800">
        {title}
      </h2>
      {empty ? (
        <div className="flex h-64 items-center justify-center text-sm text-slate-400">
          No data available yet.
        </div>
      ) : (
        <div className="h-64">{children}</div>
      )}
    </div>
  );
}

function EmptyReports() {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <h2 className="text-lg font-semibold text-slate-800">
        No report data available
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        Reports will appear here when complaints are submitted to your hall.
      </p>
    </div>
  );
}

function buildMonthlyData(complaints) {
  const now = new Date();

  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - (5 - index),
      1
    );

    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      label: date.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
      }),
      submitted: 0,
      resolved: 0,
    };
  });

  complaints.forEach((complaint) => {
    const createdAt = parseDate(complaint.created_at);

    if (createdAt) {
      const entry = months.find(
        (month) =>
          month.year === createdAt.getFullYear() &&
          month.month === createdAt.getMonth()
      );

      if (entry) entry.submitted += 1;
    }

    const resolvedAt = parseDate(complaint.resolved_at);

    if (resolvedAt) {
      const entry = months.find(
        (month) =>
          month.year === resolvedAt.getFullYear() &&
          month.month === resolvedAt.getMonth()
      );

      if (entry) entry.resolved += 1;
    }
  });

  return months;
}

export default function ReportsPage() {
  const [complaints, setComplaints] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadReports() {
      try {
        setLoading(true);
        setError("");

        const [complaintResponse, workOrderResponse, staffResponse] =
          await Promise.all([
            getHallComplaints(),
            getAuthorityWorkOrders(),
            getMaintenanceStaff(),
          ]);

        if (!active) return;

        setComplaints(getArray(complaintResponse));
        setWorkOrders(getArray(workOrderResponse));
        setStaff(getArray(staffResponse));
      } catch (err) {
        console.error("Failed to load Hall Authority reports:", err);

        if (active) {
          setError(err.message || "Failed to load report data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReports();

    return () => {
      active = false;
    };
  }, []);

  const reportData = useMemo(() => {
    const total = complaints.length;

    const completed = complaints.filter((complaint) =>
      COMPLETED_STATUSES.includes(complaint.status)
    );

    const rejected = complaints.filter(
      (complaint) => complaint.status === "Rejected"
    ).length;

    const eligibleComplaints = total - rejected;

    const resolutionRate =
      eligibleComplaints > 0
        ? (completed.length / eligibleComplaints) * 100
        : 0;

    const resolvedDurations = completed
      .map((complaint) => {
        const created = parseDate(complaint.created_at);
        const resolved = parseDate(complaint.resolved_at);

        if (!created || !resolved || resolved < created) return null;

        return (resolved - created) / (1000 * 60 * 60 * 24);
      })
      .filter((duration) => duration !== null);

    const averageResolutionTime =
      resolvedDurations.length > 0
        ? resolvedDurations.reduce((sum, days) => sum + days, 0) /
          resolvedDurations.length
        : null;

    const activeWorkOrders = workOrders.filter((order) =>
      ACTIVE_STATUSES.includes(order.status)
    );

    const workOrdersWithDueDate = activeWorkOrders.filter(
      (order) => parseDate(order.due_date)
    );

    const now = new Date();

    const overdueWorkOrders = workOrdersWithDueDate.filter((order) => {
      const dueDate = parseDate(order.due_date);
      return dueDate && dueDate < now;
    });

    const overdueRate =
      workOrdersWithDueDate.length > 0
        ? (overdueWorkOrders.length / workOrdersWithDueDate.length) * 100
        : null;

    // Complaints grouped by category
    const categoryCounts = {};

    complaints.forEach((complaint) => {
      const category = complaint.category || "Uncategorized";
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });

    const categoryData = Object.entries(categoryCounts)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    // Complaints grouped by priority
    const priorityCounts = {};

    complaints.forEach((complaint) => {
      const priority = complaint.priority || "Unspecified";
      priorityCounts[priority] = (priorityCounts[priority] || 0) + 1;
    });

    const priorityData = Object.entries(priorityCounts).map(
      ([priority, count]) => ({ priority, count })
    );

    // Monthly complaint submission and resolution trends
    const monthlyData = buildMonthlyData(complaints);

    // Maintenance staff active workload
    const staffWorkload = staff.map((member) => {
      const assignedOrders = activeWorkOrders.filter(
        (order) =>
          String(order.assigned_staff_id) === String(member.id)
      );

      return {
        id: member.id,
        name: member.full_name || "Unnamed Staff",
        active: assignedOrders.length,
      };
    });

    return {
      total,
      completed: completed.length,
      resolutionRate,
      averageResolutionTime,
      overdueRate,
      overdueCount: overdueWorkOrders.length,
      activeWorkOrderCount: activeWorkOrders.length,
      categoryData,
      priorityData,
      monthlyData,
      staffWorkload,
    };
  }, [complaints, workOrders, staff]);

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-slate-500">Loading reports...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <h2 className="font-semibold text-red-700">
          Unable to load reports
        </h2>
        <p className="mt-1 text-sm text-red-600">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (complaints.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Complaint and maintenance statistics for your hall
          </p>
        </div>
        <EmptyReports />
      </div>
    );
  }

  const {
    total,
    completed,
    resolutionRate,
    averageResolutionTime,
    overdueRate,
    overdueCount,
    activeWorkOrderCount,
    categoryData,
    priorityData,
    monthlyData,
    staffWorkload,
  } = reportData;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-500">
          Complaint and maintenance statistics for your hall
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Generated from live database records
        </p>
      </div>

      {/* Summary statistics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatBlock label="Total Complaints" value={total} />
        <StatBlock label="Completed" value={completed} />
        <StatBlock
          label="Resolution Rate"
          value={resolutionRate.toFixed(1)}
          suffix="%"
          description="Excludes rejected complaints"
        />
        <StatBlock
          label="Avg. Resolution Time"
          value={
            averageResolutionTime === null
              ? "—"
              : averageResolutionTime.toFixed(1)
          }
          suffix={averageResolutionTime === null ? "" : " days"}
          description="Based on recorded resolution dates"
        />
        <StatBlock
          label="Overdue Rate"
          value={overdueRate === null ? "—" : overdueRate.toFixed(1)}
          suffix={overdueRate === null ? "" : "%"}
          description={`${overdueCount} overdue of ${activeWorkOrderCount} active work orders`}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Complaints by Category"
          empty={categoryData.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={categoryData}
              layout="vertical"
              margin={{ left: 15, right: 15 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="category"
                width={110}
                tick={{ fontSize: 11 }}
              />
              <Tooltip />
              <Bar
                dataKey="count"
                name="Complaints"
                fill="#6366f1"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Complaints by Priority"
          empty={priorityData.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={priorityData}
                dataKey="count"
                nameKey="priority"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {priorityData.map((item, index) => (
                  <Cell
                    key={item.priority}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Complaints Over the Last 6 Months"
          empty={monthlyData.every(
            (item) => item.submitted === 0 && item.resolved === 0
          )}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="submitted"
                name="Submitted"
                stroke="#6366f1"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#10b981"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Maintenance Staff Workload"
          empty={staffWorkload.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={staffWorkload}
              layout="vertical"
              margin={{ left: 15, right: 15 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={110}
                tick={{ fontSize: 11 }}
              />
              <Tooltip />
              <Bar
                dataKey="active"
                name="Active Work Orders"
                fill="#f59e0b"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
