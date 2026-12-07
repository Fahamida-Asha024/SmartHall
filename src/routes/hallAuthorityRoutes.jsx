
import React from "react";
import { Route, Navigate } from "react-router-dom";

import HallAuthorityLayout from "../layouts/HallAuthorityLayout";

// Dashboard
import HallAuthorityDashboardPage from "../pages/hall-authority/HallAuthorityDashboardPage";

// Complaints
import AllComplaintsPage from "../pages/hall-authority/AllComplaintsPage";
import ComplaintDetailsPage from "../pages/hall-authority/ComplaintDetailsPage";

// Maintenance
import MaintenanceStaffPage from "../pages/hall-authority/MaintenanceStaffPage";
import WorkOrdersPage from "../pages/hall-authority/WorkOrdersPage";
import AssignWorkPage from "../pages/hall-authority/AssignWorkPage";
import WorkOrderDetailsPage from "../pages/hall-authority/WorkOrderDetailsPage";
import CompletedWorkPage from "../pages/hall-authority/CompletedWorkPage";

// Reports
import ReportsPage from "../pages/hall-authority/ReportsPage";

// Account
import HallAuthorityNotificationsPage from "../pages/hall-authority/HallAuthorityNotificationsPage";
import HallAuthorityProfilePage from "../pages/hall-authority/HallAuthorityProfilePage";

export default function HallAuthorityRoutes() {
  return (
    <Route
      path="/hall-authority"
      element={<HallAuthorityLayout />}
    >
      <Route index element={<Navigate to="dashboard" replace />} />

      {/* Dashboard */}
      <Route
        path="dashboard"
        element={<HallAuthorityDashboardPage />}
      />

      {/* Complaints */}
      <Route
        path="complaints"
        element={<AllComplaintsPage />}
      />

      <Route
        path="complaints/:id"
        element={<ComplaintDetailsPage />}
      />

      {/* Maintenance */}
      <Route
        path="maintenance-staff"
        element={<MaintenanceStaffPage />}
      />

      {/* Existing routes retained temporarily */}
      <Route
        path="work-orders"
        element={<WorkOrdersPage />}
      />

      <Route
        path="work-orders/:id"
        element={<WorkOrderDetailsPage />}
      />

      <Route
        path="assign-work"
        element={<AssignWorkPage />}
      />

      <Route
        path="completed-work"
        element={<CompletedWorkPage />}
      />

      {/* Reports */}
      <Route
        path="reports"
        element={<ReportsPage />}
      />

      {/* Notifications */}
      <Route
        path="notifications"
        element={<HallAuthorityNotificationsPage />}
      />

      {/* Profile */}
      <Route
        path="profile"
        element={<HallAuthorityProfilePage />}
      />
    </Route>
  );
}
