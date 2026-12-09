
import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  KeyRound,
  Mail,
  Phone,
  Wrench,
  X,
  Eye,
  EyeOff,
  ShieldCheck,
  LockKeyhole,
  CheckCircle2,
  Save,
  Loader2,
} from "lucide-react";

import { request, BASE_URL } from "../../api/apiClient";

const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, "");

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-50 py-3 last:border-b-0">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        {Icon && <Icon className="h-4 w-4 text-slate-400" />}
        {label}
      </div>

      <span className="text-right text-sm font-medium text-slate-800">
        {value || "Not provided"}
      </span>
    </div>
  );
}

export default function MaintenanceProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  const fileRef = useRef(null);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [pictureError, setPictureError] = useState("");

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

  // Fetch logged-in user's profile
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setLoading(true);
        setError("");

        const data = await request("/profile");

        if (!active) return;

        setProfile(data);
        setPhone(data.phone || "");
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  // Notify the layout when the profile or picture changes
  const notifyProfileUpdated = () => {
    window.dispatchEvent(new Event("hallmate-profile-updated"));
  };

  // Upload profile picture
  const handlePicture = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setPictureError("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setPictureError("Only JPG, PNG or WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setPictureError("Image must be under 2 MB.");
      e.target.value = "";
      return;
    }

    const form = new FormData();
    form.append("picture", file);

    try {
      setUploadingPicture(true);

      const data = await request("/profile/picture", {
        method: "POST",
        body: form,
      });

      setProfile((previous) => ({
        ...previous,
        profile_picture: data.profilePicture,
      }));

      notifyProfileUpdated();
    } catch (err) {
      setPictureError(err.message);
    } finally {
      setUploadingPicture(false);
      e.target.value = "";
    }
  };

  // Save phone number
  const handleSavePhone = async () => {
    setSaving(true);
    setFormError("");
    setSuccess("");

    try {
      await request("/profile", {
        method: "PUT",
        body: { phone },
      });

      setProfile((previous) => ({
        ...previous,
        phone,
      }));

      setEditing(false);
      setSuccess("Phone number updated successfully.");
      notifyProfileUpdated();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setPhone(profile.phone || "");
    setFormError("");
    setEditing(false);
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
      setPasswordSuccess(data.message);
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP and change password
  const handleChangePassword = async (e) => {
    e.preventDefault();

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

      setPasswordSuccess(data.message);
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
      <p className="text-sm text-slate-500">
        Loading profile...
      </p>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4">
        <p className="text-sm text-red-600">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 text-sm font-medium text-red-700 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!profile) return null;

  const fullName = profile.full_name || "Maintenance Staff";
  const pictureUrl = profile.profile_picture
    ? profile.profile_picture.startsWith("http")
      ? profile.profile_picture
      : `${API_ORIGIN}${profile.profile_picture}`
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          My Profile
        </h1>
        <p className="text-sm text-slate-500">
          View and manage your account information.
        </p>
      </div>

      {/* Profile header */}
      <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-emerald-50 to-white p-6 sm:p-8">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative h-24 w-24 shrink-0">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-emerald-100 text-3xl font-semibold text-emerald-700 shadow-sm">
              {pictureUrl ? (
                <img
                  src={pictureUrl}
                  alt={fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                fullName.charAt(0).toUpperCase()
              )}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handlePicture}
            />

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingPicture}
              aria-label="Change profile picture"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {uploadingPicture ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="text-center sm:text-left">
            <div className="flex flex-col items-center gap-2 sm:flex-row">
              <h2 className="text-xl font-bold text-slate-900">
                {fullName}
              </h2>

              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                Maintenance Staff
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              {profile.speciality || "No speciality assigned"}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {profile.hall_name || "No hall assigned"}
            </p>
          </div>
        </div>

        {pictureError && (
          <p className="mt-3 text-sm text-red-600">
            {pictureError}
          </p>
        )}
      </div>

      {/* Account information */}
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Account Information
            </h2>

            {!editing ? (
              <button
                type="button"
                onClick={() => {
                  setPhone(profile.phone || "");
                  setEditing(true);
                  setFormError("");
                  setSuccess("");
                }}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                Edit
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="text-xs font-medium text-slate-500"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSavePhone}
                  disabled={saving}
                  className="flex items-center gap-1 text-xs font-medium text-emerald-700 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            )}
          </div>

          <InfoRow icon={Wrench} label="Full Name" value={profile.full_name} />
          <InfoRow icon={Mail} label="Email" value={profile.email} />

          <div className="flex items-center justify-between gap-4 border-b border-slate-50 py-3">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Phone className="h-4 w-4 text-slate-400" />
              Phone Number
            </div>

            {editing ? (
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                maxLength={11}
                className="w-36 rounded-md border border-slate-300 px-2 py-1 text-right text-sm outline-none focus:border-emerald-500"
              />
            ) : (
              <span className="text-sm font-medium text-slate-800">
                {profile.phone || "Not provided"}
              </span>
            )}
          </div>

          <InfoRow
            icon={Wrench}
            label="Speciality"
            value={profile.speciality}
          />

          {formError && (
            <p className="mt-3 text-xs text-red-600">{formError}</p>
          )}

          {success && (
            <p className="mt-3 text-xs text-emerald-700">{success}</p>
          )}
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

          <InfoRow label="Assigned Hall" value={profile.hall_name} />

          <p className="mt-2 text-xs text-slate-400">
            Only Admin can change your speciality and hall assignment.
          </p>
        </div>

        {/* Security */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">
            Security
          </h2>

          <button
            type="button"
            onClick={() => {
              setPasswordEmail(profile.email);
              setPasswordError("");
              setPasswordSuccess("");
              setPasswordStep(1);
              setShowPasswordModal(true);
            }}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:bg-slate-50"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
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

            <span className="text-slate-300">›</span>
          </button>
        </div>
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
            aria-labelledby="maintenance-password-title"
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

            <div className="mb-5 flex items-center gap-2">
              {[1, 2, 3].map((step) => (
                <React.Fragment key={step}>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                      passwordStep >= step
                        ? "bg-emerald-600 text-white"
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
                          ? "bg-emerald-600"
                          : "bg-slate-200"
                      }`}
                    />
                  )}
                </React.Fragment>
              ))}
            </div>

            {passwordStep === 1 && (
              <>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Mail className="h-6 w-6" />
                </div>

                <h2
                  id="maintenance-password-title"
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
                    className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {sendingOtp ? "Sending..." : "Send OTP"}
                  </button>
                </div>
              </>
            )}

            {passwordStep === 2 && (
              <>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <ShieldCheck className="h-6 w-6" />
                </div>

                <h2
                  id="maintenance-password-title"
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
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-center text-lg tracking-[0.4em] outline-none focus:border-emerald-500"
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
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm outline-none focus:border-emerald-500"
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
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        minLength={8}
                        maxLength={72}
                        required
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm outline-none focus:border-emerald-500"
                      />

                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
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
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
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
                      className="text-xs font-medium text-emerald-700 disabled:opacity-50"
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

            {passwordStep === 3 && (
              <div className="py-5 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-9 w-9" />
                </div>

                <h2
                  id="maintenance-password-title"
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
                  className="mt-6 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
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
