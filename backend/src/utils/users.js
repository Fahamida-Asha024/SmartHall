
import { pool } from "../config/db.js";

export const USER_SELECT = `
  SELECT
    u.*,
    h.name AS hall_name
  FROM users u
  LEFT JOIN halls h ON h.id = u.hall_id
`;

export const userOut = (r) => ({
  id: String(r.id),
  fullName: r.full_name,
  email: r.email,
  role: r.role,
  hall: r.hall_name ?? null,
  status: r.status,
  phone: r.phone ?? "",
  designation: r.designation ?? "",
  profilePicture: r.profile_picture ?? null,
  accountActivated: Boolean(r.account_activated),
  createdAt: r.created_at,
  lastActive: r.last_active,
});

export async function findUser(id) {
  const [rows] = await pool.query(
    `${USER_SELECT} WHERE u.id = ?`,
    [id]
  );

  return rows[0] || null;
}
