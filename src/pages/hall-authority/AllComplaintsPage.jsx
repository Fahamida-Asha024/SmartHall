
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  RefreshCw,
  ChevronRight,
  ClipboardList,
} from "lucide-react";

import { getHallComplaints } from "../../api/hallAuthorityApi";
import useFetch from "../../hooks/useFetch";

const PAGE_SIZE = 8;

const STATUS_FILTERS = [
  { label: "All", value: "All" },
  { label: "Pending", value: "Pending" },
  { label: "Assigned", value: "Assigned" },
  { label: "In Progress", value: "In Progress" },
  { label: "Awaiting Verification", value: "Resolved" },
  { label: "Closed", value: "Closed" },
  { label: "Rejected", value: "Rejected" },
  { label: "Reopened", value: "Reopened" },
];

const PRIORITIES = ["All", "Critical", "High", "Medium", "Low"];

const priorityRank = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

function statusStyle(status) {
  const styles = {
    Pending: "bg-amber-50 text-amber-700",
    Assigned: "bg-blue-50 text-blue-700",
    "In Progress": "bg-indigo-50 text-indigo-700",
    Resolved: "bg-orange-50 text-orange-700",
    Closed: "bg-emerald-50 text-emerald-700",
    Rejected: "bg-rose-50 text-rose-700",
    Reopened: "bg-purple-50 text-purple-700",
  };

  return styles[status] || "bg-slate-100 text-slate-600";
}

function priorityStyle(priority) {
  const styles = {
    Critical: "bg-rose-50 text-rose-700",
    High: "bg-orange-50 text-orange-700",
    Medium: "bg-amber-50 text-amber-700",
    Low: "bg-slate-100 text-slate-600",
  };

  return styles[priority] || "bg-slate-100 text-slate-600";
}

function formatDate(value) {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AllComplaintsPage() {
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => getHallComplaints(), []);

  const complaints = Array.isArray(data) ? data : [];

  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [priority, setPriority] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const categories = useMemo(() => {
    return [
      "All",
      ...new Set(
        complaints
          .map((complaint) => complaint.category)
          .filter(Boolean)
      ),
    ];
  }, [complaints]);

  const statusCounts = useMemo(() => {
    const counts = { All: complaints.length };

    complaints.forEach((complaint) => {
      counts[complaint.status] =
        (counts[complaint.status] || 0) + 1;
    });

    return counts;
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    let result = [...complaints];

    if (activeStatus !== "All") {
      result = result.filter(
        (complaint) => complaint.status === activeStatus
      );
    }

    if (category !== "All") {
      result = result.filter(
        (complaint) => complaint.category === category
      );
    }

    if (priority !== "All") {
      result = result.filter(
        (complaint) => complaint.priority === priority
      );
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase();

      result = result.filter((complaint) => {
        return [
          complaint.title,
          complaint.complaint_code,
          complaint.student_name,
          complaint.room_number,
        ].some((value) =>
          String(value || "").toLowerCase().includes(query)
        );
      });
    }

    if (sort === "newest") {
      result.sort(
        (a, b) =>
          new Date(b.created_at) - new Date(a.created_at)
      );
    } else if (sort === "oldest") {
      result.sort(
        (a, b) =>
          new Date(a.created_at) - new Date(b.created_at)
      );
    } else if (sort === "priority") {
      result.sort(
        (a, b) =>
          (priorityRank[b.priority] || 0) -
          (priorityRank[a.priority] || 0)
      );
    }

    return result;
  }, [complaints, activeStatus, category, priority, search, sort]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredComplaints.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleComplaints = filteredComplaints.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const updateFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-slate-500">
          Loading complaints...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-white p-6">
        <p className="font-semibold text-rose-700">
          Failed to load complaints
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {error}
        </p>
        <button
          onClick={reload}
          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Complaints
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review complaints and manage maintenance work in your hall.
          </p>
        </div>

        <button
          onClick={reload}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {/* Status filters */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {STATUS_FILTERS.map((filter) => {
          const active = activeStatus === filter.value;
          const count =
            filter.value === "All"
              ? statusCounts.All
              : statusCounts[filter.value] || 0;

          return (
            <button
              key={filter.value}
              onClick={() =>
                updateFilter(setActiveStatus, filter.value)
              }
              className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                active
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {filter.label}
              <span
                className={`rounded-md px-1.5 py-0.5 text-xs ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) =>
                updateFilter(setSearch, e.target.value)
              }
              placeholder="Search title, code, student or room..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <select
            value={category}
            onChange={(e) =>
              updateFilter(setCategory, e.target.value)
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-indigo-500"
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item === "All" ? "All Categories" : item}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) =>
              updateFilter(setPriority, e.target.value)
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-indigo-500"
          >
            {PRIORITIES.map((item) => (
              <option key={item} value={item}>
                {item === "All" ? "All Priorities" : item}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            {filteredComplaints.length} complaint(s) found
          </p>

          <select
            value={sort}
            onChange={(e) => updateFilter(setSort, e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none focus:border-indigo-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priority">Highest Priority</option>
          </select>
        </div>
      </div>

      {/* Complaint list */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {visibleComplaints.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <ClipboardList className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-800">
              No complaints found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleComplaints.map((complaint) => (
              <div
                key={complaint.id}
                className="flex flex-col gap-3 p-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <ClipboardList className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-800">
                      {complaint.title || "Untitled complaint"}
                    </p>
                    <span className="text-xs text-slate-400">
                      {complaint.complaint_code || `#${complaint.id}`}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    {complaint.student_name || "Unknown student"}
                    {" · "}
                    Room {complaint.room_number || "N/A"}
                    {" · "}
                    {complaint.category || "Uncategorized"}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Submitted {formatDate(complaint.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(complaint.status)}`}
                  >
                    {complaint.status === "Resolved"
                      ? "Awaiting Verification"
                      : complaint.status || "Unknown"}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${priorityStyle(complaint.priority)}`}
                  >
                    {complaint.priority || "N/A"}
                  </span>

                  <Link
                    to={`/hall-authority/complaints/${complaint.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                  >
                    View
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {filteredComplaints.length > PAGE_SIZE && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Page {currentPage} of {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              disabled={currentPage === totalPages}
              onClick={() =>
                setPage((p) => Math.min(totalPages, p + 1))
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
