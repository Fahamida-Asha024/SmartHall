
import React, { useMemo, useState } from "react";
import { getCompletedTasks } from "../../api/maintenanceApi";
import useFetch from "../../hooks/useFetch";
import MaintenanceStatusBadge from "../../components/common/Badge/MaintenanceStatusBadge";
import PriorityBadge from "../../components/common/Badge/PriorityBadge";
import SearchBar from "../../components/common/SearchBar";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

export default function WorkHistoryPage() {
  const {
    data: tasks,
    loading,
    error,
    reload,
  } = useFetch(() => getCompletedTasks(), []);

  const [search, setSearch] = useState("");

  const completed = useMemo(() => {
    if (!Array.isArray(tasks)) return [];

    let result = tasks.filter((wo) =>
      ["Resolved", "Closed"].includes(wo.status)
    );

    if (search.trim()) {
      const q = search.trim().toLowerCase();

      result = result.filter((wo) =>
        (wo.title || "").toLowerCase().includes(q) ||
        (wo.complaint_code || "").toLowerCase().includes(q) ||
        (wo.hall_name || "").toLowerCase().includes(q)
      );
    }

    return [...result].sort(
      (a, b) =>
        new Date(b.resolved_at || b.created_at) -
        new Date(a.resolved_at || a.created_at)
    );
  }, [tasks, search]);

  if (error) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  if (loading) {
    return <Loader label="Loading work history..." />;
  }

  return (
    <div className="space-y-5">

      {/* Header */}

      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Work History
        </h1>

        <p className="text-sm text-slate-500">
          View all your completed work orders.
        </p>
      </div>

      {/* Search */}

      <div className="w-full sm:w-80">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search completed work..."
        />
      </div>

      {/* Work History */}

      <div className="rounded-2xl border border-slate-200 bg-white p-2 sm:p-4">

        {completed.length === 0 ? (
          <EmptyState
            title="No completed work yet"
            message={
              search
                ? "No completed work orders match your search."
                : "Finished work orders will appear here once you resolve assigned complaints."
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">

            {completed.map((wo) => (
              <div
                key={wo.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >

                {/* Work Information */}

                <div className="min-w-0 flex-1">

                  <p className="text-sm font-semibold text-slate-800">
                    {wo.title}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {wo.complaint_code || "No complaint code"}
                    {" • "}
                    {wo.hall_name || "Hall unavailable"}
                    {" • "}
                    {wo.category || "General"}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      Completion notes:
                    </span>{" "}
                    {wo.completion_notes || "No completion notes added."}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Completed:{" "}
                    {wo.resolved_at
                      ? new Date(wo.resolved_at).toLocaleString()
                      : "Date unavailable"}
                  </p>

                </div>

                {/* Status */}

                <div className="flex shrink-0 items-center gap-2">
                  <PriorityBadge priority={wo.priority} />
                  <MaintenanceStatusBadge status={wo.status} />
                </div>

              </div>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}
