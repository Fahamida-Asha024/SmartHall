

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  ChevronRight,
  KeyRound,
  Loader2,
  Save,
  X,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  LockKeyhole,
  CheckCircle2,
} from "lucide-react";

import { request, BASE_URL } from "../../api/apiClient";
import {
  getMyProfile,
  updateMyProfile,
  uploadMyProfilePicture,
} from "../../api/profileApi";

const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, "");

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

  // Password change states
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordStep, setPasswordStep] = useState(1);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [passwordEmail, setPasswordEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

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

  const notifyProfileUpdated = () => {
    window.dispatchEvent(new Event("hallmate-profile-updated"));
  };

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
      notifyProfileUpdated();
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
      notifyProfileUpdated();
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

    return `${API_ORIGIN}${profile.profile_picture}`;
  };

  // Open password modal
  const openPasswordModal = () => {
    setPasswordEmail(profile.email || "");
    setPasswordStep(1);
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setPasswordSuccess("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setShowPasswordModal(true);
  };

  // Close password modal
  const closePasswordModal = () => {
    if (sendingOtp || changingPassword) return;

    setShowPasswordModal(false);
    setPasswordStep(1);
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setPasswordSuccess("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  // Request OTP
  const handleSendOtp = async () => {
    setSendingOtp(true);
    setPasswordError("");
    setPasswordSuccess("");

    try {
      const data = await request(
        "/profile/change-password/request-otp",
        { method: "POST" }
      );

      setPasswordEmail(data.email || profile.email);
      setPasswordStep(2);
      setPasswordSuccess(data.message || "Verification code sent.");
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP and change password
  const handleChangePassword = async (event) => {
    event.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setPasswordError("Please enter a valid 6-digit OTP.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      setPasswordError("Password must contain 8–72 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setChangingPassword(true);

    try {
      const data = await request(
        "/profile/change-password/verify",
        {
          method: "POST",
          body: {
            otp,
            newPassword,
          },
        }
      );

      setPasswordSuccess(
        data.message || "Password changed successfully."
      );
      setPasswordStep(3);

      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setChangingPassword(false);
    }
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

          <InfoRow label="Designation" value={profile.designation} />
          <InfoRow label="Assigned Hall" value={profile.hall_name} />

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
          onClick={openPasswordModal}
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
              Verify your email and create a new password.
            </p>
          </div>

          <ChevronRight className="h-4 w-4 text-slate-300" />
        </button>
      </div>

      {/* Password modal */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closePasswordModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="authority-password-title"
            className="relative my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <button
              type="button"
              onClick={closePasswordModal}
              disabled={sendingOtp || changingPassword}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Progress */}
            <div className="mb-5 flex items-center gap-2">
              {[1, 2, 3].map((step) => (
                <React.Fragment key={step}>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                      passwordStep >= step
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {passwordStep > step ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      step
                    )}
                  </div>

                  {step !== 3 && (
                    <div
                      className={`h-0.5 flex-1 ${
                        passwordStep > step
                          ? "bg-indigo-600"
                          : "bg-slate-200"
                      }`}
                    />
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Step 1: Send OTP */}
            {passwordStep === 1 && (
              <>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <Mail className="h-6 w-6" />
                </div>

                <h2
                  id="authority-password-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Verify Your Email
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  We will send a six-digit verification code to your
                  registered email address.
                </p>

                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-1 text-xs text-slate-400">
                    Registered email
                  </p>
                  <p className="break-all text-sm font-medium text-slate-800">
                    {profile.email}
                  </p>
                </div>

                {passwordError && (
                  <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-600">
                    {passwordError}
                  </p>
                )}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={closePasswordModal}
                    disabled={sendingOtp}
                    className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={sendingOtp}
                    className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {sendingOtp ? "Sending..." : "Send OTP"}
                  </button>
                </div>
              </>
            )}

            {/* Step 2: Verify OTP and change password */}
            {passwordStep === 2 && (
              <>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <ShieldCheck className="h-6 w-6" />
                </div>

                <h2
                  id="authority-password-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Create New Password
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Enter the verification code sent to{" "}
                  <span className="font-medium text-slate-700">
                    {passwordEmail}
                  </span>.
                </p>

                <form
                  onSubmit={handleChangePassword}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Verification Code
                    </label>

                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otp}
                      onChange={(e) =>
                        setOtp(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      placeholder="Enter 6-digit OTP"
                      maxLength={6}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-center text-lg tracking-[0.4em] outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      New Password
                    </label>

                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        minLength={8}
                        maxLength={72}
                        required
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm outline-none focus:border-indigo-500"
                      />

                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Confirm New Password
                    </label>

                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) =>
                          setConfirmPassword(e.target.value)
                        }
                        placeholder="Confirm new password"
                        minLength={8}
                        maxLength={72}
                        required
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm outline-none focus:border-indigo-500"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((v) => !v)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {passwordError && (
                    <p className="rounded-lg bg-red-50 p-3 text-xs text-red-600">
                      {passwordError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    <LockKeyhole className="h-4 w-4" />
                    {changingPassword
                      ? "Updating Password..."
                      : "Verify & Change Password"}
                  </button>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={sendingOtp || changingPassword}
                      className="text-xs font-medium text-indigo-700 disabled:opacity-50"
                    >
                      {sendingOtp ? "Sending..." : "Resend OTP"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPasswordStep(1);
                        setOtp("");
                        setPasswordError("");
                        setPasswordSuccess("");
                      }}
                      disabled={sendingOtp || changingPassword}
                      className="text-xs font-medium text-slate-500"
                    >
                      Back
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* Step 3: Success */}
            {passwordStep === 3 && (
              <div className="py-5 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                  <CheckCircle2 className="h-9 w-9" />
                </div>

                <h2
                  id="authority-password-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Password Changed!
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Your password has been updated successfully.
                </p>

                <button
                  type="button"
                  onClick={closePasswordModal}
                  className="mt-6 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
