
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

const labelClass =
  "mb-1.5 block text-sm font-medium text-slate-700";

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
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("");
  const [status, setStatus] = useState("Active");

  const isEditing = Boolean(initialUser?.id);
  const isStaff = STAFF_ROLES.includes(role);

  useEffect(() => {
    if (!open) return;

    setFullName(initialUser?.fullName || "");
    setEmail(initialUser?.email || "");
    setRole(initialUser?.role || fixedRole || "Student");
    setHall(initialUser?.hall || "");
    setPhone(initialUser?.phone || "");
    setDesignation(initialUser?.designation || "");
    setStatus(initialUser?.status || "Active");
  }, [open, initialUser, fixedRole]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (saving) return;

    if (!fullName.trim() || !email.trim()) return;

    if (isStaff && (!hall || !phone.trim() || !designation.trim())) {
      return;
    }

    onSave({
      ...initialUser,
      fullName: fullName.trim(),
      email: email.trim(),
      role,
      hall: isStaff ? hall : null,
      phone: phone.trim(),
      designation: designation.trim(),
      status,
    });
  };

  const hallNames = halls.map((item) =>
    typeof item === "string" ? item : item.name
  ).filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 px-4 py-6">
      <div className="my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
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
                onChange={(e) => {
                  setRole(e.target.value);
                  setHall("");
                  setDesignation("");
                }}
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

          {isStaff && (
            <>
              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                  placeholder="Enter phone number"
                  maxLength={20}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {role === "Hall Authority" ? "Designation" : "Speciality"}
                </label>
                <input
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className={inputClass}
                  placeholder={
                    role === "Hall Authority"
                      ? "e.g. Provost / Assistant Provost"
                      : "e.g. Electrician / Plumber"
                  }
                  maxLength={100}
                />
              </div>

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

              {!isEditing && (
                <div className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">
                  An account activation link will be sent to this email.
                  The staff member will create their own password.
                </div>
              )}
            </>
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
