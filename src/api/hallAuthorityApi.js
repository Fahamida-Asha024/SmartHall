
import { request } from "./apiClient";

// Dashboard
export async function getAuthorityDashboard() {
  return request("/authority/dashboard");
}

// Complaints
export async function getHallComplaints() {
  return request("/authority/complaints");
}

export async function getComplaintDetails(id) {
  return request(`/authority/complaints/${id}`);
}

// Maintenance staff
export async function getMaintenanceStaff() {
  return request("/authority/staff");
}

// Work orders
export async function getAuthorityWorkOrders() {
  return request("/authority/work-orders");
}

// Assign or reassign maintenance staff
export async function assignWork(complaintId, data) {
  return request(`/authority/complaints/${complaintId}/assign`, {
    method: "PATCH",
    body: data,
  });
}

// Reject a pending complaint
export async function rejectComplaint(complaintId, reason) {
  return request(`/authority/complaints/${complaintId}/reject`, {
    method: "PATCH",
    body: { reason },
  });
}

// Verify completed work or request further work
export async function verifyComplaint(complaintId, action) {
  return request(`/authority/complaints/${complaintId}/verify`, {
    method: "PATCH",
    body: { action },
  });
}
