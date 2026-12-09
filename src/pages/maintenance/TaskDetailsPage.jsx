
import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  MapPin,
  Home,
  Building2,
  User,
  CalendarDays,
  Wrench,
} from "lucide-react";

import { getTaskDetails, updateTaskStatus } from "../../api/maintenanceApi";
import useFetch from "../../hooks/useFetch";
import MaintenanceStatusBadge from "../../components/common/Badge/MaintenanceStatusBadge";
import PriorityBadge from "../../components/common/Badge/PriorityBadge";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import { useToast } from "../../components/common/Toast";

export default function TaskDetailsPage() {
  const { id } = useParams();
  const toast = useToast();

  const {
    data: order,
    loading,
    error,
    reload,
  } = useFetch(() => getTaskDetails(id), [id]);

  const [workerNotes, setWorkerNotes] = useState("");
  const [updating, setUpdating] = useState(false);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !order) return <Loader label="Loading task details..." />;

  const setStatus = async (newStatus) => {
    setUpdating(true);

    try {
      await updateTaskStatus(order.id, {
        status: newStatus,
        notes: workerNotes,
      });

      toast?.showToast(`Task marked as ${newStatus}!`, "success");
      reload();
    } catch (err) {
      alert("ERROR: " + (err.message || "Failed to update status."));
    } finally {
      setUpdating(false);
    }
  };

  const isRoomComplaint = order.location_type === "Room";
  const isCommonAreaComplaint = order.location_type === "Common Area";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        to="/maintenance/dashboard"
        className="inline-flex items-center gap-1 text-sm text-slate-500 transition hover:text-slate-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Task Header and Details */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-medium text-slate-400">
              {order.complaint_code}
            </p>

            <h1 className="mt-1 text-xl font-bold text-slate-900">
              {order.title}
            </h1>
          </div>

          <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:items-end">
            <MaintenanceStatusBadge status={order.status} />
            <PriorityBadge priority={order.priority} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <InfoItem
            icon={User}
            label="Student"
            value={order.student_name}
          />

          <InfoItem
            icon={Building2}
            label="Hall"
            value={order.hall_name}
          />

          <InfoItem
            icon={Wrench}
            label="Category"
            value={order.category}
          />

          <InfoItem
            icon={CalendarDays}
            label="Expected Completion"
            value={
              order.expected_completion
                ? new Date(order.expected_completion).toLocaleDateString()
                : "N/A"
            }
          />
        </div>

        {/* Complaint Location */}
        <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/60 p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="rounded-lg bg-indigo-100 p-2">
              <MapPin className="h-5 w-5 text-indigo-600" />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Complaint Location
              </h2>
              <p className="text-xs text-slate-500">
                Where the maintenance work is required
              </p>
            </div>
          </div>

          {isRoomComplaint ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <LocationItem
                icon={Building2}
                label="Block"
                value={order.location_block}
              />

              <LocationItem
                icon={Home}
                label="Room Number"
                value={order.location_room_number}
              />
            </div>
          ) : isCommonAreaComplaint ? (
            <div className="space-y-3">
              <LocationItem
                icon={MapPin}
                label="Common Area"
                value={order.location_area}
              />

              <LocationItem
                icon={Building2}
                label="Specific Location"
                value={order.location_details}
              />
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Location information is not available for this complaint.
            </p>
          )}
        </div>

        {/* Complaint Description */}
        <div className="mt-6 rounded-xl bg-slate-50 p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
            Complaint Description
          </p>

          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {order.description || "No description provided."}
          </p>

          {order.assignment_instructions && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-indigo-500">
                Hall Authority Instructions
              </p>

              <p className="whitespace-pre-wrap text-sm leading-6 text-indigo-700">
                {order.assignment_instructions}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Work Notes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-800">
          Work Notes
        </h2>

        <p className="mt-1 text-xs text-slate-400">
          Add relevant information about the maintenance work (visible to admin).
        </p>

        <textarea
          value={workerNotes}
          onChange={(e) => setWorkerNotes(e.target.value)}
          rows={4}
          placeholder="Write notes about the maintenance work..."
          className="mt-4 w-full resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {/* Actions */}
      {order.status !== "Resolved" && order.status !== "Closed" && (
        <div className="flex justify-end">
          {order.status === "Assigned" && (
            <button
              onClick={() => setStatus("In Progress")}
              disabled={updating}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Play className="h-4 w-4" />
              {updating ? "Updating..." : "Start Work"}
            </button>
          )}

          {order.status === "Reopened" && (
            <button
              onClick={() => setStatus("In Progress")}
              disabled={updating}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Play className="h-4 w-4" />
              {updating ? "Updating..." : "Resume Work"}
            </button>
          )}

          {order.status === "In Progress" && (
            <button
              onClick={() => setStatus("Resolved")}
              disabled={updating}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {updating ? "Updating..." : "Mark as Completed"}
            </button>
          )}
        </div>
      )}

      {(order.status === "Resolved" || order.status === "Closed") && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600" />
          <p className="text-sm font-semibold text-emerald-800">
            Work Completed
          </p>
          <p className="text-xs text-emerald-600">
            This work order has been successfully resolved.
          </p>
        </div>
      )}
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-slate-100 p-2">
        <Icon className="h-4 w-4 text-slate-500" />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-slate-800">
          {value || "N/A"}
        </p>
      </div>
    </div>
  );
}

function LocationItem({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg border border-indigo-100 bg-white p-3">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-indigo-500" />
        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>

      <p className="mt-1.5 break-words text-base font-bold text-slate-900">
        {value || "N/A"}
      </p>
    </div>
  );
}
