
import React, { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  Bell,
  LogOut,
  Building2,
  Menu,
  X,
  Clock3,
} from "lucide-react";

import useNotifications from "../hooks/useNotifications";
import { getMyProfile } from "../api/profileApi";
import { BASE_URL } from "../api/apiClient";

const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, "");

const NAV_ITEMS = [
  {
    to: "/maintenance/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    to: "/maintenance/history",
    label: "Work History",
    icon: Clock3,
  },
  {
    to: "/maintenance/notifications",
    label: "Notifications",
    icon: Bell,
  },
  {
    to: "/maintenance/profile",
    label: "Profile",
    icon: User,
  },
];

function SidebarContent({ onNavigate }) {
  const { unreadCount } = useNotifications();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600">
          <Building2 className="h-5 w-5 text-white" />
        </div>

        <div>
          <p className="text-sm font-semibold text-white">
            HallMate
          </p>
          <p className="text-xs text-slate-400">
            Maintenance Portal
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {item.label}

              {item.label === "Notifications" && unreadCount > 0 && (
                <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 px-3 py-4">
        <button
          onClick={() => {
            localStorage.removeItem("token");
            window.location.href = "/login";
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );
}

export default function MaintenanceLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const data = await getMyProfile();

        if (active) {
          setProfile(data);
        }
      } catch (error) {
        console.error("Failed to load maintenance profile:", error);
      }
    };

    loadProfile();

    const handleProfileUpdate = () => {
      loadProfile();
    };

    window.addEventListener(
      "hallmate-profile-updated",
      handleProfileUpdate
    );

    return () => {
      active = false;
      window.removeEventListener(
        "hallmate-profile-updated",
        handleProfileUpdate
      );
    };
  }, []);

  const fullName = profile?.full_name || "Maintenance Staff";

  const pictureUrl = profile?.profile_picture
    ? profile.profile_picture.startsWith("http")
      ? profile.profile_picture
      : `${API_ORIGIN}${profile.profile_picture}`
    : null;

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 bg-slate-900 md:block">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />

          <aside className="relative z-50 h-full w-64 bg-slate-900">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 text-slate-400 hover:text-white"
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

      {/* Main content */}
      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <button
            onClick={() => setMobileOpen(true)}
            className="text-slate-500 hover:text-slate-700 md:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>

          <div className="hidden text-sm font-medium text-slate-500 md:block">
            Maintenance Portal
          </div>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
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

            <span className="hidden text-sm font-medium text-slate-700 sm:block">
              {fullName}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
