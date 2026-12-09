
import React, { useEffect, useState } from "react";
import { X } from "lucide-react";

const ALL_ROLES = [
  "Student",
  "Hall Authority",
  "Maintenance Staff",
  "Admin",
];

const STAFF_ROLES = ["Hall Authority", "Maintenance Staff"];

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export default function CreateEditUserModal({
  open,
  initialUser,
  fixedRole,
  halls = [],
  saving = false,
  onSave,
  onClose,
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(fixedRole || "Student");
  const [hall, setHall] = useState("");
  const [designation, setDesignation] = useState("");
  const [speciality, setSpeciality] = useState("");
  const [status, setStatus] = useState("Active");

  const isEditing = Boolean(initialUser?.id);
  const isStaff = STAFF_ROLES.includes(role);

  useEffect(() => {
    if (!open) return;

    setFullName(initialUser?.fullName || "");
    setEmail(initialUser?.email || "");
    setRole(initialUser?.role || fixedRole || "Student");
    setHall(initialUser?.hall || "");
    setDesignation(initialUser?.designation || "");
    setSpeciality(initialUser?.speciality || "");
    setStatus(initialUser?.status || "Active");
  }, [open, initialUser, fixedRole]);

  if (!open) return null;

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    setHall("");
    setDesignation("");
    setSpeciality("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (saving) return;
    if (!fullName.trim() || !email.trim()) return;

    if (isStaff && !hall) return;

    if (role === "Hall Authority" && !designation.trim()) return;
    if (role === "Maintenance Staff" && !speciality.trim()) return;

    onSave({
      ...initialUser,
      fullName: fullName.trim(),
      email: email.trim(),
      role,
      hall: isStaff ? hall : null,
      designation: role === "Hall Authority" ? designation.trim() : "",
      speciality: role === "Maintenance Staff" ? speciality.trim() : "",
      status,
    });
  };

  const hallNames = halls
    .map((item) => (typeof item === "string" ? item : item.name))
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 px-4 py-6">
      <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-lg">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            {isEditing ? "Edit User" : "Create User"}
          </h3>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
              placeholder="Enter full name"
              maxLength={100}
            />
          </div>

          <div>
            <label className={labelClass}>Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="Enter email address"
              maxLength={150}
            />
          </div>

          {!fixedRole && (
            <div>
              <label className={labelClass}>Role</label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value)}
                className={`${inputClass} bg-white`}
              >
                {ALL_ROLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          )}

          {role === "Hall Authority" && (
            <div>
              <label className={labelClass}>Designation</label>
              <input
                required
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className={inputClass}
                placeholder="e.g. Provost / Assistant Provost"
                maxLength={100}
              />
            </div>
          )}

          {role === "Maintenance Staff" && (
            <div>
              <label className={labelClass}>Speciality</label>
              <input
                required
                value={speciality}
                onChange={(e) => setSpeciality(e.target.value)}
                className={inputClass}
                placeholder="e.g. Electrician / Plumber"
                maxLength={100}
              />
            </div>
          )}

          {isStaff && (
            <div>
              <label className={labelClass}>Assigned Hall</label>
              <select
                required
                value={hall}
                onChange={(e) => setHall(e.target.value)}
                className={`${inputClass} bg-white`}
              >
                <option value="">Select a hall</option>
                {hallNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              <p className="mt-1 text-xs text-slate-400">
                {role === "Hall Authority"
                  ? "This Hall Authority will manage the selected hall."
                  : "This Maintenance Staff member will be assigned to the selected hall."}
              </p>
            </div>
          )}

          {isStaff && !isEditing && (
            <div className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">
              A temporary password will be sent to this email address.
              The staff member must change it after logging in.
            </div>
          )}

          <div>
            <label className={labelClass}>Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={`${inputClass} bg-white`}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
