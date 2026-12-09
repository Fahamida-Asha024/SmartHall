import React from "react";
import { Link } from "react-router-dom";
import {
  PlusCircle,
  FileText,
  ChevronRight,
  Clock,
  Loader2,
  CheckCircle2,
  RotateCcw,
  Inbox,
  Bell,
} from "lucide-react";

import {
  getStudentDashboard,
  getMyComplaints,
} from "../../api/studentApi";

import { getNotifications } from "../../api/notificationApi";

import useFetch from "../../hooks/useFetch";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import StatusBadge from "../../components/common/Badge/StatusBadge";
import CategoryIcon from "../../components/common/CategoryIcon";

// ---------------- Stat Card ----------------
function StatCard({ label, value, icon: Icon, color }) {
  const colors = {
    indigo: {
      bg: "bg-indigo-50",
      text: "text-indigo-600",
      iconBg: "bg-indigo-100",
    },
    amber: {
      bg: "bg-amber-50",
      text: "text-amber-600",
      iconBg: "bg-amber-100",
    },
    sky: {
      bg: "bg-sky-50",
      text: "text-sky-600",
      iconBg: "bg-sky-100",
    },
    emerald: {
      bg: "bg-emerald-50",
      text: "text-emerald-600",
      iconBg: "bg-emerald-100",
    },
    rose: {
      bg: "bg-rose-50",
      text: "text-rose-600",
      iconBg: "bg-rose-100",
    },
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="relative z-10 flex items-start justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-slate-500">
            {label}
          </p>
          <p className="text-3xl font-extrabold text-slate-800">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[color].iconBg} ${colors[color].text}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div
        className={`absolute -bottom-6 -right-6 h-24 w-24 rounded-full ${colors[color].bg} opacity-50`}
      />
    </div>
  );
}

// ---------------- Complaint Row ----------------
function ComplaintRow({ complaint }) {
  return (
    <Link
      to={`/student/complaints/${complaint.complaint_code || complaint.id}`}
      className="flex flex-col justify-between gap-3 rounded-xl border-b border-slate-50 p-4 transition hover:bg-slate-50 last:border-0 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 items-center gap-4">
        <CategoryIcon category={complaint.category} size="md" />

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800">
            {complaint.title}
          </p>

          <p className="mt-0.5 text-xs font-medium text-slate-400">
            {complaint.complaint_code || complaint.id}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <StatusBadge status={complaint.status} />
      </div>
    </Link>
  );
}

// ---------------- Notification Row ----------------
function NotificationRow({ notification }) {
  return (
    <div
      className={`rounded-xl border p-4 transition ${
        notification.read
          ? "border-slate-100 bg-white"
          : "border-indigo-100 bg-indigo-50/30"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="line-clamp-1 text-sm font-semibold text-slate-800">
          {notification.title}
        </p>

        {!notification.read && (
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
        )}
      </div>

      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
        {notification.message}
      </p>

      {notification.timestamp && (
        <p className="mt-2 text-[11px] text-slate-400">
          {new Date(notification.timestamp).toLocaleString()}
        </p>
      )}
    </div>
  );
}

// ---------------- Main Dashboard ----------------
export default function StudentDashboardPage() {
  const {
    data: dashData,
    loading: dashLoading,
    error: dashError,
    reload: dashReload,
  } = useFetch(() => getStudentDashboard(), []);

  const {
    data: complaints,
    loading: compLoading,
  } = useFetch(() => getMyComplaints(), []);

  const {
    data: notifications,
    loading: notificationLoading,
    error: notificationError,
  } = useFetch(() => getNotifications(), []);

  // Dashboard loading
  if (dashError) {
    return (
      <ErrorState
        message={dashError}
        onRetry={dashReload}
      />
    );
  }

  if (dashLoading || compLoading || notificationLoading) {
    return <Loader label="Loading dashboard..." />;
  }

  // Statistics
  const counts = dashData?.counts || {
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    reopened: 0,
  };

  // Recent complaints
  const recentlySubmitted = Array.isArray(complaints)
    ? complaints.slice(0, 4)
    : [];

  // Recent real notifications
  const recentNotifications = Array.isArray(notifications)
    ? notifications.slice(0, 3)
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-8">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back 👋
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Here's an overview of your hall complaints.
          </p>
        </div>

        <Link
          to="/student/complaints/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
        >
          <PlusCircle className="h-4 w-4" />
          Submit New Complaint
        </Link>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Total Complaints"
          value={counts.total}
          icon={Inbox}
          color="indigo"
        />

        <StatCard
          label="Pending"
          value={counts.pending}
          icon={Clock}
          color="amber"
        />

        <StatCard
          label="In Progress"
          value={counts.inProgress}
          icon={Loader2}
          color="sky"
        />

        <StatCard
          label="Resolved"
          value={counts.resolved}
          icon={CheckCircle2}
          color="emerald"
        />

        <StatCard
          label="Reopened"
          value={counts.reopened}
          icon={RotateCcw}
          color="rose"
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 pt-2 lg:grid-cols-3">

        {/* Recent Complaints */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm lg:col-span-2">

          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800">
              Recent Complaints
            </h2>

            <Link
              to="/student/complaints"
              className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View All
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-1">
            {recentlySubmitted.length === 0 ? (
              <div className="py-12 text-center">
                <FileText className="mx-auto mb-3 h-10 w-10 text-slate-200" />

                <p className="text-sm text-slate-400">
                  You haven't submitted any complaints yet.
                </p>
              </div>
            ) : (
              recentlySubmitted.map((complaint) => (
                <ComplaintRow
                  key={complaint.id}
                  complaint={complaint}
                />
              ))
            )}
          </div>
        </div>

        {/* Real Notifications */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm lg:col-span-1">

          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-indigo-600" />

              <h2 className="text-base font-bold text-slate-800">
                Notifications
              </h2>
            </div>

            <Link
              to="/student/notifications"
              className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View All
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-3">

            {notificationError ? (
              <div className="py-8 text-center">
                <p className="text-sm text-red-500">
                  Unable to load notifications.
                </p>
              </div>
            ) : recentNotifications.length === 0 ? (
              <div className="py-10 text-center">
                <Bell className="mx-auto mb-3 h-9 w-9 text-slate-200" />

                <p className="text-sm text-slate-400">
                  No notifications yet.
                </p>
              </div>
            ) : (
              recentNotifications.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                />
              ))
            )}

          </div>
        </div>
      </div>
    </div>
  );
}