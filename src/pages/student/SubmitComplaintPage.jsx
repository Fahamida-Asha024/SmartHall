
import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  X,
  ImagePlus,
  MapPin,
  Home,
  Upload,
  FileImage,
  Trash2,
  AlertCircle,
  ChevronDown,
} from "lucide-react";

import { submitComplaint } from "../../api/studentApi";
import { request } from "../../api/apiClient";

const CATEGORIES = [
  "Electrical",
  "Plumbing",
  "Internet",
  "Cleaning",
  "Furniture",
  "Dining",
  "Security",
  "Environment",
  "Other",
];

const PRIORITIES = ["Low", "Medium", "High", "Emergency"];

const COMMON_AREAS = [
  "Corridor",
  "Washroom",
  "Dining Hall",
  "Staircase",
  "Kitchen",
  "Rooftop",
  "Laundry Area",
  "Study Room",
  "Other",
];

const PRIORITY_STYLES = {
  Low: "bg-slate-400",
  Medium: "bg-amber-500",
  High: "bg-orange-500",
  Emergency: "bg-rose-600",
};

const MAX_IMAGES = 4;
const MAX_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10";

const labelClass =
  "mb-2 block text-sm font-semibold text-slate-700";

export default function SubmitComplaintPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    category: CATEGORIES[0],
    description: "",
    priority: "Medium",
    locationType: "Room",
    locationArea: "",
    locationDetails: "",
  });

  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");

  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);

  const fileRef = useRef(null);
  const imagesRef = useRef(images);

  imagesRef.current = images;

  // ------------------------------------------
  // FETCH STUDENT PROFILE
  // ------------------------------------------

  useEffect(() => {
    let active = true;

    request("/profile")
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch((err) => {
        if (active) {
          setProfileError(
            err.message || "Could not load your room information."
          );
        }
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // ------------------------------------------
  // CLEANUP IMAGE PREVIEWS
  // ------------------------------------------

  useEffect(
    () => () => {
      imagesRef.current.forEach((image) =>
        URL.revokeObjectURL(image.preview)
      );
    },
    []
  );

  // ------------------------------------------
  // FORM UPDATE
  // ------------------------------------------

  const update = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setErrors((current) => ({
      ...current,
      [key]: undefined,
    }));
  };

  // ------------------------------------------
  // IMAGE UPLOAD
  // ------------------------------------------

  const handleImages = (e) => {
    const picked = Array.from(e.target.files);
    e.target.value = "";

    const next = [...images];
    let message;

    for (const file of picked) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        message = "Only JPG, PNG or WEBP images are allowed.";
        continue;
      }

      if (file.size > MAX_SIZE) {
        message = `${file.name} is larger than 5 MB.`;
        continue;
      }

      if (next.length >= MAX_IMAGES) {
        message = `You can add up to ${MAX_IMAGES} images.`;
        break;
      }

      next.push({
        file,
        preview: URL.createObjectURL(file),
      });
    }

    setImages(next);

    setErrors((current) => ({
      ...current,
      images: message,
    }));
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(images[index].preview);

    setImages(images.filter((_, i) => i !== index));

    setErrors((current) => ({
      ...current,
      images: undefined,
    }));
  };

  // ------------------------------------------
  // SUBMIT COMPLAINT
  // ------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    if (!form.title.trim()) {
      newErrors.title = "Please enter a complaint title.";
    }

    if (!form.description.trim()) {
      newErrors.description = "Please describe the issue.";
    } else if (form.description.trim().length < 10) {
      newErrors.description =
        "Please provide at least 10 characters of detail.";
    }

    if (form.locationType === "Room") {
      if (profileLoading) {
        newErrors.locationType =
          "Please wait for your room information to load.";
      } else if (
        !profile?.block?.trim() ||
        !profile?.room_number?.trim()
      ) {
        newErrors.locationType =
          "Registered room information is missing. Please contact the administrator or select Common Area.";
      }
    }

    if (form.locationType === "Common Area") {
      if (!form.locationArea) {
        newErrors.locationArea = "Please select an area.";
      }

      if (!form.locationDetails.trim()) {
        newErrors.locationDetails =
          "Please provide the exact location.";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      const response = await submitComplaint({
        ...form,
        images: images.map((image) => image.file),
      });

      setSubmittedComplaint({
        id: response.code,
        ...form,
        locationBlock:
          form.locationType === "Room" ? profile.block : null,
        locationRoomNumber:
          form.locationType === "Room"
            ? profile.room_number
            : null,
        status: "Pending",
      });
    } catch (err) {
      alert(err.message || "Failed to submit complaint.");
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------
  // CANCEL
  // ------------------------------------------

  const handleCancel = () => navigate("/student/dashboard");

  // ------------------------------------------
  // SUCCESS SCREEN
  // ------------------------------------------

  if (submittedComplaint) {
    const locationLabel =
      submittedComplaint.locationType === "Room"
        ? `Block ${submittedComplaint.locationBlock}, Room ${submittedComplaint.locationRoomNumber}`
        : `${submittedComplaint.locationArea} — ${submittedComplaint.locationDetails}`;

    return (
      <div className="mx-auto max-w-xl py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
            <Check className="h-8 w-8 text-emerald-600" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Complaint Submitted!
          </h1>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
            Your complaint has been successfully received. The hall
            administration will review it shortly.
          </p>

          <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50/70 p-5 text-left">
            {[
              ["Complaint ID", submittedComplaint.id],
              ["Title", submittedComplaint.title],
              ["Category", submittedComplaint.category],
              ["Location", locationLabel],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-b border-slate-200/70 py-3 last:border-0"
              >
                <span className="shrink-0 text-sm text-slate-500">
                  {label}
                </span>
                <span className="text-right text-sm font-semibold text-slate-800">
                  {value}
                </span>
              </div>
            ))}

            <div className="flex justify-between py-3">
              <span className="text-sm text-slate-500">Status</span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                Pending
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              onClick={() => navigate("/student/complaints")}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              View My Complaints
            </button>

            <button
              onClick={() => navigate("/student/dashboard")}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------
  // MAIN FORM
  // ------------------------------------------

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* PAGE HEADER */}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
            Student Services
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Submit a Complaint
          </h1>

          <p className="mt-1.5 text-sm text-slate-500">
            Report an issue in your hall and help us improve your living
            environment.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 sm:self-auto">
          <AlertCircle className="h-3.5 w-3.5 text-indigo-500" />
          Fields marked <span className="font-bold text-rose-500">*</span> are required
        </div>
      </div>

      {/* FORM CARD */}

      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="grid grid-cols-1 gap-0 lg:grid-cols-2">
          {/* LEFT COLUMN */}

          <div className="space-y-6 p-5 sm:p-7">
            {/* CATEGORY */}

            <div>
              <label className={labelClass}>
                Category <span className="text-rose-500">*</span>
              </label>

              <div className="relative">
                <select
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                  className={`${inputClass} appearance-none pr-10`}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* TITLE */}

            <div>
              <label className={labelClass}>
                Complaint Title <span className="text-rose-500">*</span>
              </label>

              <input
                type="text"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                placeholder="e.g. Ceiling fan not working"
                className={`${inputClass} ${
                  errors.title ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10" : ""
                }`}
              />

              {errors.title && (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.title}
                </p>
              )}
            </div>

            {/* PRIORITY */}

            <div>
              <label className={labelClass}>
                Priority <span className="text-rose-500">*</span>
              </label>

              <div className="relative">
                <span
                  className={`absolute left-3.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full ${PRIORITY_STYLES[form.priority]}`}
                />

                <select
                  value={form.priority}
                  onChange={(e) => update("priority", e.target.value)}
                  className={`${inputClass} appearance-none pl-9 pr-10`}
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>

                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* LOCATION */}

            <div className="border-t border-slate-100 pt-6">
              <div className="mb-3">
                <label className="block text-sm font-semibold text-slate-800">
                  Where is the issue?{" "}
                  <span className="text-rose-500">*</span>
                </label>

                <p className="mt-1 text-xs text-slate-500">
                  Choose the location of the problem.
                </p>
              </div>

              {/* LOCATION SELECTOR CARDS */}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => update("locationType", "Room")}
                  className={`group rounded-xl border p-4 text-left transition duration-200 ${
                    form.locationType === "Room"
                      ? "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/10"
                      : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl transition ${
                      form.locationType === "Room"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600"
                    }`}
                  >
                    <Home className="h-5 w-5" />
                  </div>

                  <p className={`text-sm font-bold ${
                    form.locationType === "Room"
                      ? "text-indigo-700"
                      : "text-slate-800"
                  }`}>
                    My Room
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Your registered room
                  </p>

                  {form.locationType === "Room" && (
                    <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
                      <Check className="h-3.5 w-3.5" />
                      Selected
                    </div>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => update("locationType", "Common Area")}
                  className={`group rounded-xl border p-4 text-left transition duration-200 ${
                    form.locationType === "Common Area"
                      ? "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/10"
                      : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl transition ${
                      form.locationType === "Common Area"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600"
                    }`}
                  >
                    <MapPin className="h-5 w-5" />
                  </div>

                  <p className={`text-sm font-bold ${
                    form.locationType === "Common Area"
                      ? "text-indigo-700"
                      : "text-slate-800"
                  }`}>
                    Common Area
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Shared hall facilities
                  </p>

                  {form.locationType === "Common Area" && (
                    <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
                      <Check className="h-3.5 w-3.5" />
                      Selected
                    </div>
                  )}
                </button>
              </div>

              {errors.locationType && (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.locationType}
                </p>
              )}

              {/* ROOM INFORMATION */}

              {form.locationType === "Room" && (
                <div className="mt-4 rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-white p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                      <Home className="h-4 w-4" />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Registered Room
                      </p>
                      <p className="text-xs text-slate-500">
                        Retrieved from your student profile
                      </p>
                    </div>
                  </div>

                  {profileLoading ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
                      <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
                    </div>
                  ) : profile?.block?.trim() &&
                    profile?.room_number?.trim() ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg border border-slate-100 bg-white p-3">
                        <p className="text-xs font-medium text-slate-500">
                          Block
                        </p>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {profile.block}
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-100 bg-white p-3">
                        <p className="text-xs font-medium text-slate-500">
                          Room Number
                        </p>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {profile.room_number}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-rose-100 bg-rose-50 p-3">
                      <p className="text-xs leading-5 text-rose-700">
                        {profileError ||
                          "Your registered block or room number is missing. Please contact the administrator or select Common Area."}
                      </p>
                    </div>
                  )}

                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    Your registered room will automatically be attached
                    to this complaint.
                  </p>
                </div>
              )}

              {/* COMMON AREA */}

              {form.locationType === "Common Area" && (
                <div className="mt-4 space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                  <div>
                    <label className={labelClass}>
                      Select Area <span className="text-rose-500">*</span>
                    </label>

                    <div className="relative">
                      <select
                        value={form.locationArea}
                        onChange={(e) =>
                          update("locationArea", e.target.value)
                        }
                        className={`${inputClass} appearance-none pr-10 ${
                          errors.locationArea ? "border-rose-400" : ""
                        }`}
                      >
                        <option value="">Choose an area</option>

                        {COMMON_AREAS.map((area) => (
                          <option key={area} value={area}>
                            {area}
                          </option>
                        ))}
                      </select>

                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>

                    {errors.locationArea && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600">
                        {errors.locationArea}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>
                      Exact Location{" "}
                      <span className="text-rose-500">*</span>
                    </label>

                    <textarea
                      value={form.locationDetails}
                      onChange={(e) =>
                        update("locationDetails", e.target.value)
                      }
                      rows={3}
                      placeholder="e.g. 2nd floor corridor, near Room 205"
                      className={`${inputClass} resize-none ${
                        errors.locationDetails ? "border-rose-400" : ""
                      }`}
                    />

                    {errors.locationDetails && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600">
                        {errors.locationDetails}
                      </p>
                    )}

                    <p className="mt-1.5 text-xs leading-5 text-slate-500">
                      Include the floor, nearby room, or a landmark to
                      help maintenance staff locate the issue.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN */}

          <div className="border-t border-slate-100 p-5 sm:p-7 lg:border-l lg:border-t-0">
            {/* DESCRIPTION */}

            <div>
              <label className={labelClass}>
                Description <span className="text-rose-500">*</span>
              </label>

              <p className="mb-2 text-xs text-slate-500">
                Explain what happened and how the issue affects you.
              </p>

              <textarea
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                rows={7}
                placeholder="Describe the issue in detail. When did it start? What exactly is not working?"
                className={`${inputClass} resize-none leading-6 ${
                  errors.description
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10"
                    : ""
                }`}
              />

              <div className="mt-1.5 flex items-center justify-between">
                {errors.description ? (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.description}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">
                    Minimum 10 characters
                  </p>
                )}

                <span className="text-xs tabular-nums text-slate-400">
                  {form.description.length} characters
                </span>
              </div>
            </div>

            {/* ATTACHMENTS */}

            <div className="mt-7">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">
                  Attach Photos
                </label>

                <span className="text-xs font-medium text-slate-400">
                  Optional · {images.length}/{MAX_IMAGES}
                </span>
              </div>

              <p className="mb-3 text-xs text-slate-500">
                Add photos to help the hall authority understand the
                problem.
              </p>

              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={handleImages}
              />

              {/* UPLOAD AREA */}

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={images.length >= MAX_IMAGES}
                className="group flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-7 text-center transition hover:border-indigo-300 hover:bg-indigo-50/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200/70 transition group-hover:scale-105 group-hover:ring-indigo-200">
                  <Upload className="h-5 w-5" />
                </div>

                <p className="text-sm font-semibold text-slate-700">
                  Click to upload photos
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  JPG, PNG or WEBP · Maximum 5 MB each
                </p>

                <span className="mt-3 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm ring-1 ring-slate-200/70">
                  Browse Files
                </span>
              </button>

              {/* IMAGE PREVIEWS */}

              {images.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {images.map((image, index) => (
                    <div
                      key={image.preview}
                      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <img
                        src={image.preview}
                        alt={`Attachment ${index + 1}`}
                        className="h-24 w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        aria-label={`Remove image ${index + 1}`}
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/75 text-white opacity-100 transition hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <div className="flex items-center gap-1.5 px-2 py-2">
                        <FileImage className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        <span className="truncate text-xs text-slate-500">
                          {image.file.name}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {errors.images && (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.images}
                </p>
              )}
            </div>

            {/* HELPFUL NOTE */}

            <div className="mt-7 flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm">
                <AlertCircle className="h-4 w-4" />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Before submitting
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Make sure your complaint details and location are
                  accurate. This will help the hall administration
                  assign the issue to the right staff member.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-xs text-slate-400">
            Please provide accurate information for faster resolution.
          </p>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={handleCancel}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                (profileLoading && form.locationType === "Room")
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Submitting...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Submit Complaint
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
