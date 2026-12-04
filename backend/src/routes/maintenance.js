
import { Router } from "express";
import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import {
  notifyUser,
  notifyHallAuthorities,
} from "../utils/notify.js";

const router = Router();

/**
 * GET /maintenance/dashboard
 * Dashboard statistics for logged-in maintenance staff.
 */
router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const staffId = req.user.id;

    const [rows] = await pool.query(
      `SELECT status, COUNT(*) AS count
       FROM complaints
       WHERE assigned_staff_id = ?
       GROUP BY status`,
      [staffId]
    );

    const counts = {
      total: 0,
      assigned: 0,
      inProgress: 0,
      completed: 0,
    };

    for (const row of rows) {
      const count = Number(row.count);
      counts.total += count;

      if (row.status === "Assigned" || row.status === "Reopened") {
        counts.assigned += count;
      }

      if (row.status === "In Progress") {
        counts.inProgress += count;
      }

      if (["Resolved", "Closed"].includes(row.status)) {
        counts.completed += count;
      }
    }

    res.json({ counts });
  })
);

/**
 * GET /maintenance/tasks
 * Fetch active work orders assigned to the logged-in staff member.
 */
router.get(
  "/tasks",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT
         c.*,
         u.full_name AS student_name,
         u.phone AS student_phone,
         h.name AS hall_name
       FROM complaints c
       LEFT JOIN users u ON c.student_id = u.id
       LEFT JOIN halls h ON c.hall_id = h.id
       WHERE c.assigned_staff_id = ?
         AND c.status IN ('Assigned', 'In Progress', 'Reopened')
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json(rows);
  })
);

/**
 * GET /maintenance/completed
 * Fetch resolved and closed work orders.
 */
router.get(
  "/completed",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT
         c.*,
         u.full_name AS student_name,
         u.phone AS student_phone,
         h.name AS hall_name
       FROM complaints c
       LEFT JOIN users u ON c.student_id = u.id
       LEFT JOIN halls h ON c.hall_id = h.id
       WHERE c.assigned_staff_id = ?
         AND c.status IN ('Resolved', 'Closed')
       ORDER BY c.resolved_at DESC, c.created_at DESC`,
      [req.user.id]
    );

    res.json(rows);
  })
);

/**
 * GET /maintenance/tasks/:id
 * Get details of a work order assigned to this staff member.
 */
router.get(
  "/tasks/:id",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT
         c.*,
         u.full_name AS student_name,
         u.phone AS student_phone,
         u.email AS student_email,
         h.name AS hall_name
       FROM complaints c
       LEFT JOIN users u ON c.student_id = u.id
       LEFT JOIN halls h ON c.hall_id = h.id
       WHERE c.id = ?
         AND c.assigned_staff_id = ?`,
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      throw new HttpError(404, "Work order not found.");
    }

    res.json(rows[0]);
  })
);

/**
 * PATCH /maintenance/tasks/:id/status
 *
 * Allowed transitions:
 * Assigned -> In Progress
 * Reopened -> In Progress
 * In Progress -> Resolved
 */
router.patch(
  "/tasks/:id/status",
  asyncHandler(async (req, res) => {
    const { status, notes } = req.body;

    const allowedTransitions = {
      Assigned: ["In Progress"],
      Reopened: ["In Progress"],
      "In Progress": ["Resolved"],
    };

    const [rows] = await pool.query(
      `SELECT *
       FROM complaints
       WHERE id = ?
         AND assigned_staff_id = ?`,
      [req.params.id, req.user.id]
    );

    const complaint = rows[0];

    if (!complaint) {
      throw new HttpError(404, "Work order not found.");
    }

    if (!allowedTransitions[complaint.status]?.includes(status)) {
      throw new HttpError(
        400,
        `Cannot change status from ${complaint.status} to ${status}.`
      );
    }

    let completionNotes = null;

    if (status === "Resolved") {
      completionNotes = String(notes || "").trim();

      if (!completionNotes) {
        throw new HttpError(
          400,
          "Completion notes are required."
        );
      }

      completionNotes = completionNotes.slice(0, 5000);
    }

    if (status === "Resolved") {
      await pool.query(
        `UPDATE complaints
         SET status = 'Resolved',
             completion_notes = ?,
             resolved_at = UTC_TIMESTAMP()
         WHERE id = ?
           AND assigned_staff_id = ?`,
        [completionNotes, complaint.id, req.user.id]
      );
    } else {
      await pool.query(
        `UPDATE complaints
         SET status = 'In Progress'
         WHERE id = ?
           AND assigned_staff_id = ?`,
        [complaint.id, req.user.id]
      );
    }

    const label = `"${complaint.title}" (${complaint.complaint_code})`;

    if (status === "In Progress") {
      await notifyUser(complaint.student_id, {
        type: "progress",
        title: "Work started on your complaint",
        message: `${req.user.full_name} started working on ${label}.`,
        complaintId: complaint.id,
      });
    }

    if (status === "Resolved") {
      await notifyUser(complaint.student_id, {
        type: "resolved",
        title: "Your complaint has been resolved",
        message: `${req.user.full_name} marked ${label} as resolved. The Hall Authority will verify the work.`,
        complaintId: complaint.id,
      });

      await notifyHallAuthorities(complaint.hall_id, {
        type: "verification",
        title: "Work completed - verification needed",
        message: `${req.user.full_name} completed ${label}. Please verify the work.`,
        complaintId: complaint.id,
      });
    }

    res.json({
      message: "Work order status updated successfully.",
      status,
    });
  })
);

export default router;
