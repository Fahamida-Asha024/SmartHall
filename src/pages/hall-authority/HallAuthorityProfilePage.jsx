
import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  ChevronRight,
  KeyRound,
  Loader2,
  Save,
  X,
} from "lucide-react";

import { BASE_URL } from "../../api/apiClient";
import {
  getMyProfile,
  updateMyProfile,
  uploadMyProfilePicture,
} from "../../api/profileApi";

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-800">
        {value || "Not provided"}
      </span>
    </div>
  );
}

export default function HallAuthorityProfilePage() {
  const [profile, setProfile] = useState(null);
  const [phone, setPhone] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInputRef = useRef(null);

  const loadProfile = async () => {
    try {
      setError("");
      const data = await getMyProfile();

      setProfile(data);
      setPhone(data.phone || "");
    } catch (err) {
      setError(err.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSave = async () => {
    const cleanedPhone = phone.trim();

    if (cleanedPhone && !/^01\d{9}$/.test(cleanedPhone)) {
      setError("Phone number must be 11 digits and start with 01.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await updateMyProfile({ phone: cleanedPhone });
      await loadProfile();

      setEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setPhone(profile?.phone || "");
    setEditing(false);
    setError("");
  };

  const handlePictureChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG or WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must not exceed 2 MB.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      await uploadMyProfilePicture(file);
      await loadProfile();

      setSuccess("Profile picture updated successfully.");
    } catch (err) {
      setError(err.message || "Failed to upload profile picture.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const getPictureUrl = () => {
    if (!profile?.profile_picture) return null;

    if (profile.profile_picture.startsWith("http")) {
      return profile.profile_picture;
    }

    const serverUrl = BASE_URL.replace(/\/api\/?$/, "");
    return `${serverUrl}${profile.profile_picture}`;
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <span className="ml-2 text-sm text-slate-500">
          Loading profile...
        </span>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        {error || "Unable to load your profile."}
        <button
          onClick={() => {
            setLoading(true);
            loadProfile();
          }}
          className="ml-3 font-semibold underline"
        >
          Retry
        </button>
      </div>
    );
  }

  const pictureUrl = getPictureUrl();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500">
          View and manage your account information
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Profile card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <div className="relative mx-auto mb-4 h-24 w-24">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-purple-100 text-3xl font-semibold text-purple-600">
              {pictureUrl ? (
                <img
                  src={pictureUrl}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                profile.full_name?.charAt(0)?.toUpperCase() || "U"
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="Change profile picture"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePictureChange}
              className="hidden"
            />
          </div>

          <p className="text-base font-semibold text-slate-900">
            {profile.full_name}
          </p>

          <p className="text-sm text-slate-500">
            {profile.designation || "Hall Authority"}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {profile.hall_name || "No hall assigned"}
          </p>
        </div>

        {/* Personal information */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Personal Information
            </h2>

            {!editing ? (
              <button
                onClick={() => {
                  setPhone(profile.phone || "");
                  setEditing(true);
                  setError("");
                  setSuccess("");
                }}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Edit
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={handleCancel}
                  disabled={saving}
                  className="text-xs font-medium text-slate-500"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1 text-xs font-medium text-indigo-600 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save
                </button>
              </div>
            )}
          </div>

          <InfoRow label="Full Name" value={profile.full_name} />
          <InfoRow label="Email" value={profile.email} />

          <div className="flex items-center justify-between gap-4 py-2 text-sm">
            <span className="text-slate-500">Phone Number</span>

            {editing ? (
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                maxLength={11}
                className="w-36 rounded-md border border-slate-300 px-2 py-1 text-right text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100"
              />
            ) : (
              <span className="font-medium text-slate-800">
                {profile.phone || "Not provided"}
              </span>
            )}
          </div>
        </div>

        {/* Assignment */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Assignment
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">
              Read-only
            </span>
          </div>

          <InfoRow
            label="Designation"
            value={profile.designation}
          />
          <InfoRow
            label="Assigned Hall"
            value={profile.hall_name}
          />

          <p className="mt-2 text-xs text-slate-400">
            Only Admin can change your hall assignment and designation.
          </p>
        </div>
      </div>

      {/* Security */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-800">
          Security
        </h2>

        <button
          type="button"
          onClick={() => {
            window.location.href = "/hall-authority/change-password";
          }}
          className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:bg-slate-50"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
            <KeyRound className="h-4 w-4" />
          </div>

          <div className="flex-1">
            <p className="text-sm font-medium text-slate-800">
              Change Password
            </p>
            <p className="text-xs text-slate-400">
              Update your password to keep your account secure.
            </p>
          </div>

          <ChevronRight className="h-4 w-4 text-slate-300" />
        </button>
      </div>
    </div>
  );
}
