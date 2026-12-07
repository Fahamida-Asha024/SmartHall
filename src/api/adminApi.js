
import { request } from "./apiClient";

/* ==================================================================
   HallMate — Admin API
   All functions use the real backend.
================================================================== */

/* ==================================================================
   USERS
================================================================== */

/**
 * GET /admin/users
 * Query: role, search, status, hall, page, pageSize
 * Response: { items: User[], total: number }
 */
export async function getUsers({
  role,
  search,
  status,
  hall,
  page = 1,
  pageSize = 6,
} = {}) {
  return request("/admin/users", {
    params: { role, search, status, hall, page, pageSize },
  });
}

/**
 * POST /admin/users
 * Body:
 * {
 *   fullName, email, role, phone,
 *   designation, hall, status
 * }
 *
 * For Hall Authority and Maintenance Staff,
 * the backend sends an account activation email.
 */
export async function createUser(data) {
  return request("/admin/users", {
    method: "POST",
    body: data,
  });
}

/**
 * PUT /admin/users/:id
 */
export async function updateUser(id, data) {
  return request(`/admin/users/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: data,
  });
}

/**
 * PATCH /admin/users/:id/status
 * Body: { status: "Active" | "Inactive" }
 */
export async function setUserStatus(id, status) {
  return request(`/admin/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: { status },
  });
}

/**
 * DELETE /admin/users/:id
 */
export async function deleteUser(id) {
  return request(`/admin/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

/**
 * POST /admin/users/:id/reset-password
 * Sends a password reset link.
 */
export async function resetUserPassword(id) {
  return request(
    `/admin/users/${encodeURIComponent(id)}/reset-password`,
    { method: "POST" }
  );
}

/**
 * GET /admin/halls
 * Expected response: string[] or the shape supported by the page.
 */
export async function getHalls() {
  return request("/admin/halls");
}

/* ==================================================================
   DASHBOARD
================================================================== */

/**
 * GET /admin/dashboard
 */
export async function getDashboard() {
  return request("/admin/dashboard");
}

/* ==================================================================
   ADMIN NOTIFICATIONS
================================================================== */

/**
 * GET /admin/notifications
 */
export async function getNotifications() {
  return request("/admin/notifications");
}

/**
 * PATCH /admin/notifications/:id/read
 */
export async function markNotificationRead(id) {
  return request(
    `/admin/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH" }
  );
}

/**
 * PATCH /admin/notifications/read-all
 */
export async function markAllNotificationsRead() {
  return request("/admin/notifications/read-all", {
    method: "PATCH",
  });
}

/* ==================================================================
   SYSTEM SETTINGS
================================================================== */

/**
 * GET /admin/settings
 */
export async function getSystemSettings() {
  return request("/admin/settings");
}

/**
 * PUT /admin/settings
 */
export async function updateSystemSettings(data) {
  return request("/admin/settings", {
    method: "PUT",
    body: data,
  });
}

/**
 * GET /admin/notification-events
 */
export async function getNotificationEvents() {
  return request("/admin/notification-events");
}

/**
 * PUT /admin/notification-events
 */
export async function updateNotificationEvents(events) {
  return request("/admin/notification-events", {
    method: "PUT",
    body: events,
  });
}

/* ==================================================================
   COMPLAINT CONFIGURATION
   Resources: categories | priorities | statuses
================================================================== */

/**
 * GET /admin/config/:resource
 */
export async function getConfigItems(resource) {
  return request(`/admin/config/${encodeURIComponent(resource)}`);
}

/**
 * POST /admin/config/:resource
 */
export async function createConfigItem(resource, data) {
  return request(`/admin/config/${encodeURIComponent(resource)}`, {
    method: "POST",
    body: data,
  });
}

/**
 * PUT /admin/config/:resource/:id
 */
export async function updateConfigItem(resource, id, data) {
  return request(
    `/admin/config/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: data,
    }
  );
}

/**
 * DELETE /admin/config/:resource/:id
 */
export async function deleteConfigItem(resource, id) {
  return request(
    `/admin/config/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

/* ==================================================================
   ROLES & PERMISSIONS
================================================================== */

/**
 * GET /admin/roles
 */
export async function getRolePermissions() {
  return request("/admin/roles");
}

/**
 * PUT /admin/roles/:role
 * Body: { permissions: [{ label, enabled }] }
 */
export async function updateRolePermissions(role, permissions) {
  return request(
    `/admin/roles/${encodeURIComponent(role)}`,
    {
      method: "PUT",
      body: { permissions },
    }
  );
}

/* ==================================================================
   ACTIVITY LOG
================================================================== */

/**
 * GET /admin/audit-log
 * Query: search, role, action, startDate, endDate, page, pageSize
 */
export async function getAuditLog({
  search,
  role,
  action,
  startDate,
  endDate,
  page = 1,
  pageSize = 8,
} = {}) {
  return request("/admin/audit-log", {
    params: {
      search,
      role,
      action,
      startDate,
      endDate,
      page,
      pageSize,
    },
  });
}

/**
 * GET /admin/audit-log/actions
 */
export async function getAuditActions() {
  return request("/admin/audit-log/actions");
}

/* ==================================================================
   REPORTS
================================================================== */

/**
 * GET /admin/reports
 * Query: startDate, endDate
 */
export async function getReports({ startDate, endDate } = {}) {
  return request("/admin/reports", {
    params: { startDate, endDate },
  });
}

/* ==================================================================
   ADMIN PROFILE
================================================================== */

/**
 * GET /admin/profile
 */
export async function getAdminProfile() {
  return request("/admin/profile");
}

/**
 * PUT /admin/profile
 * Body: { phone }
 */
export async function updateAdminProfile(data) {
  return request("/admin/profile", {
    method: "PUT",
    body: data,
  });
}

/**
 * POST /admin/profile/change-password
 * Body: { currentPassword, newPassword }
 */
export async function changeAdminPassword({
  currentPassword,
  newPassword,
}) {
  return request("/admin/profile/change-password", {
    method: "POST",
    body: { currentPassword, newPassword },
  });
}
