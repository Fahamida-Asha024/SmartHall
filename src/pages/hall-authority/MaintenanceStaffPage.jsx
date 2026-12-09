
import React, { useMemo, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  Phone,
  Wrench,
  User,
  UsersRound,
} from "lucide-react";

import { getMaintenanceStaff } from "../../api/hallAuthorityApi";
import useFetch from "../../hooks/useFetch";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

export default function MaintenanceStaffPage() {
  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => getMaintenanceStaff(), []);

  const [search, setSearch] = useState("");

  const staffList = Array.isArray(data) ? data : [];

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return staffList;

    return staffList.filter((staff) =>
      [
        staff.full_name,
        staff.designation,
        staff.phone,
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [staffList, search]);

  if (loading && !data) {
    return <Loader label="Loading maintenance staff..." />;
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Maintenance Staff
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View the maintenance team assigned to your hall.
          </p>
        </div>

        <button
          onClick={reload}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">
                Total Maintenance Staff
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {staffList.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UsersRound className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">
                Available in Your Hall
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {staffList.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, designation or phone..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Showing {filteredStaff.length} of {staffList.length} staff member(s)
        </p>
      </div>

      {/* Staff directory */}
      {filteredStaff.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Users className="h-7 w-7" />
          </div>

          <h2 className="mt-4 font-semibold text-slate-800">
            {staffList.length === 0
              ? "No maintenance staff yet"
              : "No matching staff found"}
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {staffList.length === 0
              ? "Maintenance staff members will appear here once the Admin creates their accounts and assigns them to your hall."
              : "Try another search term to find a staff member."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredStaff.map((staff) => (
            <div
              key={staff.id}
              className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <User className="h-6 w-6" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold text-slate-900">
                    {staff.full_name || "Staff Member"}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {staff.designation || "Maintenance Staff"}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Wrench className="h-4 w-4 text-slate-400" />
                  <span>
                    {staff.designation || "Maintenance"}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Phone className="h-4 w-4 text-slate-400" />
                  {staff.phone ? (
                    <a
                      href={`tel:${staff.phone}`}
                      className="hover:text-indigo-600"
                    >
                      {staff.phone}
                    </a>
                  ) : (
                    <span>No phone number provided</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
