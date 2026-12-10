
import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  ChartNoAxesColumnIncreasing,
  Bell,
  User,
  LogOut,
  Building2,
  Menu,
  X,
} from "lucide-react";

import { getMyProfile } from "../api/profileApi";
import { BASE_URL } from "../api/apiClient";
import useNotifications from "../hooks/useNotifications";

const API_ORIGIN = BASE_URL.replace(/\/api$/, "");

// Supports both Cloudinary URLs and older local image paths.
const getImageUrl = (url) => {
  if (!url) return null;

  if (url.startsWith("http")) {
    return url;
  }

  return `${API_ORIGIN}${url}`;
};

const NAV_ITEMS = [
  {
    to: "/hall-authority/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    to: "/hall-authority/complaints",
    label: "Complaints",
    icon: MessageSquare,
  },
  {
    to: "/hall-authority/maintenance-staff",
    label: "Maintenance Staff",
    icon: Users,
  },
  {
    to: "/hall-authority/reports",
    label: "Reports",
    icon: ChartNoAxesColumnIncreasing,
  },
  {
    to: "/hall-authority/notifications",
    label: "Notifications",
    icon: Bell,
  },
  {
    to: "/hall-authority/profile",
    label: "Profile",
    icon: User,
  },
];

function SidebarContent({ onNavigate }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("hallmate_role");
    localStorage.removeItem("hallmate_name");

    navigate("/login", { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div className="border-b border-slate-200 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600">
            <Building2 className="h-5 w-5 text-white" />
          </div>

          <div>
            <p className="text-base font-bold text-slate-900">
              HallMate
            </p>
            <p className="text-xs text-slate-400">
              Hall Authority Portal
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          Main Menu
        </p>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/hall-authority/complaints"}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-purple-50 text-purple-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="border-t border-slate-200 px-3 py-4">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </div>
    </div>
  );
}

export default function HallAuthorityLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const { unreadCount } = useNotifications();

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await getMyProfile();

        if (active) {
          setProfile(
            response?.user ||
            response?.profile ||
            response
          );
        }
      } catch (error) {
        console.error(
          "Failed to load Hall Authority profile:",
          error
        );
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const fullName =
    profile?.full_name ||
    localStorage.getItem("hallmate_name") ||
    "Hall Authority";

  const hallName =
    profile?.hall_name || "Hall Authority Portal";

  const profilePicture = getImageUrl(
    profile?.profile_picture
  );

  const initial =
    fullName.trim().charAt(0).toUpperCase() || "H";

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:fixed md:inset-y-0 md:flex">
        <div className="w-full">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close sidebar"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />

          <aside className="absolute inset-y-0 left-0 z-10 w-72 bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-20 rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>

            <SidebarContent
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col md:ml-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="hidden min-w-0 md:block">
              <p className="truncate text-sm font-semibold text-slate-800">
                {hallName}
              </p>

              <p className="text-xs text-slate-400">
                Hall Authority Dashboard
              </p>
            </div>

            <div className="md:hidden">
              <p className="text-sm font-bold text-slate-900">
                HallMate
              </p>
            </div>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-3 sm:gap-4">
            {/* Notifications */}
            <NavLink
              to="/hall-authority/notifications"
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <Bell className="h-5 w-5" />

              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </NavLink>

            <div className="h-8 w-px bg-slate-200" />

            {/* Profile */}
            <NavLink
              to="/hall-authority/profile"
              className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-slate-50 sm:px-2"
            >
              {profilePicture ? (
                <img
                  src={profilePicture}
                  alt="Profile"
                  className="h-9 w-9 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                  {initial}
                </div>
              )}

              <div className="hidden max-w-40 text-left sm:block">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {profileLoading ? "Loading..." : fullName}
                </p>

                <p className="text-xs text-slate-400">
                  Hall Authority
                </p>
              </div>
            </NavLink>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
