
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Phone,
  User,
  ChevronDown,
} from "lucide-react";

// ======================================
// HALL CONFIGURATION
// ======================================

const halls = [
  "Shah Paran Hall",
  "Ayesha Siddiqa Hall",
  "Bijoy 24 Hall",
  "Begum Sirajunnessa Chowdhury Hall",
  "Fatimah Tuz Zahra Hall",
  "Syed Mujtaba Ali Hall",
];

const hallIdMap = {
  "Shah Paran Hall": 1,
  "Ayesha Siddiqa Hall": 2,
  "Bijoy 24 Hall": 3,
  "Begum Sirajunnessa Chowdhury Hall": 4,
  "Fatimah Tuz Zahra Hall": 5,
  "Syed Mujtaba Ali Hall": 6,
};

// ======================================
// DEPARTMENTS
// ======================================

const departments = [
  "Computer Science & Engineering",
  "Software Engineering",
  "Electrical & Electronic Engineering",
  "Architecture",
  "Forestry & Environmental Sciences",
  "Chemical Engineering & Polymer Science",
  "Civil & Environmental Engineering",
  "Food Engineering & Tea Technology",
  "Industrial & Production Engineering",
  "Mechanical Engineering",
  "Petroleum & Mining Engineering",
  "Biochemistry & Molecular Biology",
  "Genetic Engineering & Biotechnology",
  "Business Administration",
  "Chemistry",
  "Geography & Environment",
  "Mathematics",
  "Oceanography",
  "Physics",
  "Statistics",
  "Anthropology",
  "Bangla",
  "Economics",
  "English",
  "Political Studies",
  "Public Administration",
  "Social Work",
  "Sociology",
];

// ======================================
// ROOM NUMBER HELPERS
// ======================================

const makeRange = (start, end) =>
  Array.from({ length: end - start + 1 }, (_, i) =>
    String(start + i)
  );

// Approximate room numbers for halls
// whose actual room lists have not been collected yet.

const approximateRooms = {
  "Block A": [
    ...makeRange(101, 120),
    ...makeRange(201, 220),
    ...makeRange(301, 320),
    ...makeRange(401, 420),
  ],
  "Block B": [
    ...makeRange(101, 120),
    ...makeRange(201, 220),
    ...makeRange(301, 320),
    ...makeRange(401, 420),
  ],
  "Block C": [
    ...makeRange(101, 120),
    ...makeRange(201, 220),
    ...makeRange(301, 320),
    ...makeRange(401, 420),
  ],
  "Block D": [
    ...makeRange(101, 120),
    ...makeRange(201, 220),
    ...makeRange(301, 320),
    ...makeRange(401, 420),
  ],
};

// Actual room numbers collected for Ayesha Siddiqa Hall

const ayeshaRooms = {
  "Block A": [
    ...makeRange(103, 106),
    ...makeRange(201, 207),
    ...makeRange(301, 306),
    "308",
    "309",
    ...makeRange(401, 410),
  ],

  "Block B": [
    ...makeRange(112, 116),
    ...makeRange(211, 216),
    "B-02",
    "B-04",
    ...makeRange(311, 319),
    "block-b extension-2",
    ...makeRange(411, 419),
  ],

  "Block D": [
    ...makeRange(126, 131),
    ...makeRange(227, 232),
    ...makeRange(330, 338).map((room) => `${room} (Ex-1)`),
    ...makeRange(430, 438).map((room) => `${room} (Ex-2)`),
  ],
};

const getBlocks = (hallName) => {
  if (hallName === "Ayesha Siddiqa Hall") {
    return ["Block A", "Block B", "Block D"];
  }

  return ["Block A", "Block B", "Block C", "Block D"];
};

const getRooms = (hallName, block) => {
  if (!hallName || !block) return [];

  if (hallName === "Ayesha Siddiqa Hall") {
    return ayeshaRooms[block] || [];
  }

  return approximateRooms[block] || [];
};

// ======================================
// MAIN COMPONENT
// ======================================

export default function StepRegistrationInfo({
  formData,
  updateFormData,
  onNext,
  onBack,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");

  const availableBlocks = getBlocks(formData.hallName);
  const availableRooms = getRooms(formData.hallName, formData.block);

  // ======================================
  // HANDLE HALL CHANGE
  // ======================================

  const handleHallChange = (e) => {
    const selectedHall = e.target.value;

    updateFormData("hallName", selectedHall);

    // Reset block and room when hall changes
    updateFormData("block", "");
    updateFormData("roomNumber", "");
  };

  // ======================================
  // HANDLE BLOCK CHANGE
  // ======================================

  const handleBlockChange = (e) => {
    updateFormData("block", e.target.value);

    // Reset room when block changes
    updateFormData("roomNumber", "");
  };

  // ======================================
  // FORM VALIDATION
  // ======================================

  const handleNext = (e) => {
    e.preventDefault();
    setError("");

    const requiredFields = [
      ["fullName", "Full name"],
      ["phone", "Phone number"],
      ["session", "Session"],
      ["department", "Department"],
      ["hallName", "Hall"],
      ["block", "Block"],
      ["roomNumber", "Room number"],
      ["password", "Password"],
      ["confirmPassword", "Confirm password"],
    ];

    for (const [field, label] of requiredFields) {
      if (!formData[field]?.trim()) {
        setError(`Please enter your ${label.toLowerCase()}.`);
        return;
      }
    }

    if (
      !formData.studentId?.trim() ||
      !formData.universityEmail?.trim()
    ) {
      setError(
        "Student ID and university email are missing. Please go back and check."
      );
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const hallId = hallIdMap[formData.hallName];

    if (!hallId) {
      setError("Please select a valid hall.");
      return;
    }

    if (!availableBlocks.includes(formData.block)) {
      setError("Please select a valid block for your hall.");
      return;
    }

    if (!availableRooms.includes(formData.roomNumber)) {
      setError("Please select a valid room number for your block.");
      return;
    }

    // Account creation happens only in StepTerms.jsx.
    onNext();
  };

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

      {/* HEADER */}

      <div className="mb-7">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50">
          <GraduationCap className="h-5 w-5 text-indigo-600" />
        </div>

        <h1 className="mb-1 text-xl font-bold text-slate-900">
          Complete your registration
        </h1>

        <p className="text-sm leading-6 text-slate-500">
          Add your personal details, academic information, hall information,
          and create a password.
        </p>
      </div>

      <form onSubmit={handleNext} className="space-y-7">

        {/* PERSONAL INFORMATION */}

        <section>
          <div className="mb-4 border-b border-slate-100 pb-2">
            <h2 className="text-sm font-semibold text-slate-800">
              Personal Information
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Tell us a little about yourself.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <div>
              <label
                htmlFor="fullName"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Full Name
              </label>

              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="fullName"
                  type="text"
                  value={formData.fullName || ""}
                  onChange={(e) =>
                    updateFormData("fullName", e.target.value)
                  }
                  placeholder="Enter your full name"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="phone"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Phone Number
              </label>

              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="phone"
                  type="tel"
                  value={formData.phone || ""}
                  onChange={(e) =>
                    updateFormData("phone", e.target.value)
                  }
                  placeholder="Enter your phone number"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

          </div>
        </section>

        {/* ACADEMIC INFORMATION */}

        <section>
          <div className="mb-4 border-b border-slate-100 pb-2">
            <h2 className="text-sm font-semibold text-slate-800">
              Academic Information
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Select your academic information.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <SelectField
              label="Session"
              value={formData.session}
              onChange={(e) =>
                updateFormData("session", e.target.value)
              }
              options={[
                "2021-2022",
                "2022-2023",
                "2023-2024",
                "2024-2025",
                "2025-2026",
                "2026-2027",
              ]}
              placeholder="Select session"
            />

            <SelectField
              label="Department"
              value={formData.department}
              onChange={(e) =>
                updateFormData("department", e.target.value)
              }
              options={departments}
              placeholder="Select department"
            />

          </div>
        </section>

        {/* HALL INFORMATION */}

        <section>
          <div className="mb-4 border-b border-slate-100 pb-2">
            <h2 className="text-sm font-semibold text-slate-800">
              Hall Information
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Select your current hall and room details.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <SelectField
              label="Hall Name"
              value={formData.hallName}
              onChange={handleHallChange}
              options={halls}
              placeholder="Select hall"
            />

            <SelectField
              label="Block"
              value={formData.block}
              onChange={handleBlockChange}
              options={availableBlocks}
              placeholder={
                formData.hallName
                  ? "Select block"
                  : "Select hall first"
              }
              disabled={!formData.hallName}
            />

          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">

            <SelectField
              label="Room Number"
              value={formData.roomNumber}
              onChange={(e) =>
                updateFormData("roomNumber", e.target.value)
              }
              options={availableRooms}
              placeholder={
                !formData.block
                  ? "Select block first"
                  : "Select room"
              }
              disabled={!formData.block}
            />

          </div>

          {formData.hallName &&
            formData.hallName !== "Ayesha Siddiqa Hall" && (
              <p className="mt-3 text-xs text-amber-600">
                Note: Approximate room numbers are currently displayed for
                this hall. Actual room lists will be updated later.
              </p>
            )}

        </section>

        {/* PASSWORD */}

        <section>
          <div className="mb-4 border-b border-slate-100 pb-2">
            <h2 className="text-sm font-semibold text-slate-800">
              Create Password
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Choose a password for your HallMate account.
            </p>
          </div>

          <div className="space-y-4">

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password || ""}
                  onChange={(e) =>
                    updateFormData("password", e.target.value)
                  }
                  placeholder="Create a password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Confirm Password
              </label>

              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword || ""}
                  onChange={(e) =>
                    updateFormData("confirmPassword", e.target.value)
                  }
                  placeholder="Confirm your password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((previous) => !previous)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

          </div>
        </section>

        {/* ERROR MESSAGE */}

        {error && (
          <p
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* BUTTONS */}

        <div className="flex gap-3 pt-2">

          <button
            type="button"
            onClick={onBack}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <button
            type="submit"
            className="inline-flex flex-[2] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>

        </div>

      </form>
    </div>
  );
}

// ======================================
// REUSABLE SELECT FIELD
// ======================================

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>

      <div className="relative">
        <select
          value={value || ""}
          onChange={onChange}
          disabled={disabled}
          className={`w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 py-2.5 pr-10 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${
            value ? "text-slate-900" : "text-slate-400"
          }`}
        >
          <option value="" disabled>
            {placeholder}
          </option>

          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  );
}
