
import { pool } from "../config/db.js";

/**
 * Send a notification to an individual user.
 * Notification failure should not break the main request.
 */
export async function notifyUser(
  userId,
  { type = "system", title, message, complaintId = null }
) {
  if (!userId) {
    console.warn("Notification skipped: missing user ID");
    return false;
  }

  try {
    await pool.query(
      `INSERT INTO user_notifications
       (user_id, type, title, message, complaint_id)
       VALUES (?, ?, ?, ?, ?)`,
      [
        userId,
        type,
        title,
        String(message || "").slice(0, 500),
        complaintId,
      ]
    );

    console.log(`Notification sent to user ${userId}`);
    return true;
  } catch (err) {
    console.error(
      `User notification failed for user ${userId}:`,
      err.message
    );
    return false;
  }
}

/**
 * Notify every active Hall Authority assigned to a hall.
 */
export async function notifyHallAuthorities(hallId, payload) {
  if (!hallId) {
    console.error("Authority notification skipped: missing hall ID");
    return 0;
  }

  try {
    const [authorities] = await pool.query(
      `SELECT id, full_name, hall_id
       FROM users
       WHERE role = 'Hall Authority'
         AND status = 'Active'
         AND hall_id = ?`,
      [hallId]
    );

    console.log(
      `Found ${authorities.length} Hall Authority account(s) for hall ${hallId}`
    );

    if (authorities.length === 0) {
      console.warn(`No active Hall Authority found for hall ${hallId}`);
      return 0;
    }

    const results = await Promise.all(
      authorities.map(async (authority) => {
        console.log(
          `Sending complaint notification to ${authority.full_name} (${authority.id})`
        );

        return notifyUser(authority.id, payload);
      })
    );

    const successful = results.filter(Boolean).length;

    console.log(
      `Authority notifications: ${successful}/${authorities.length} successful`
    );

    return successful;
  } catch (err) {
    console.error("Authority notification failed:", err.message);
    return 0;
  }
}
