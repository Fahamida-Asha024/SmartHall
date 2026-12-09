
import React from "react";
import { Route } from "react-router-dom";

import AdminLayout from "../layouts/AdminLayout";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import UserManagementPage from "../pages/admin/users/UserManagementPage";
import CategoriesPage from "../pages/admin/complaint-system/CategoriesPage";
import ReportsPage from "../pages/admin/monitoring/ReportsPage";
import ActivityLogPage from "../pages/admin/monitoring/ActivityLogPage";
import AdminProfilePage from "../pages/admin/AdminProfilePage";
import SystemSettingsPage from "../pages/admin/system/SystemSettingsPage";
import HallAuthorityManagementPage from "../pages/admin/hall-authority/HallAuthorityManagementPage";
import MaintenanceStaffManagementPage from "../pages/admin/maintenance-staff/MaintenanceStaffManagementPage";
import AdminNotificationsPage from "../pages/admin/AdminNotificationsPage";

export default function adminRoutes() {
  return (
    <Route path="/admin" element={<AdminLayout />}>
      <Route path="dashboard" element={<AdminDashboardPage />} />
      <Route path="users" element={<UserManagementPage />} />
      <Route path="categories" element={<CategoriesPage />} />
      <Route path="reports" element={<ReportsPage />} />
      <Route path="activity-log" element={<ActivityLogPage />} />
      <Route path="profile" element={<AdminProfilePage />} />
      <Route path="system-settings" element={<SystemSettingsPage />} />
      <Route path="hall-authorities" element={<HallAuthorityManagementPage />} />
      <Route path="maintenance-staff" element={<MaintenanceStaffManagementPage />} />
      <Route path="notifications" element={<AdminNotificationsPage />} />
    </Route>
  );
}
