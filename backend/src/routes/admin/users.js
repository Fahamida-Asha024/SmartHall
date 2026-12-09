
import { Router } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";

import { pool } from "../../config/db.js";
import asyncHandler from "../../utils/asyncHandler.js";
import HttpError from "../../utils/HttpError.js";
import { logAction } from "../../utils/audit.js";
import { sendMail } from "../../utils/mailer.js";

import {
  USER_SELECT,
  userOut,
  findUser,
} from "../../utils/users.js";

/* =====================================================
   CONSTANTS
=====================================================*/

const ROLES = [
  "Student",
  "Hall Authority",
  "Maintenance Staff",
  "Admin",
];

const STATUSES = ["Active", "Inactive"];

const ROLES_WITH_HALL = [
  "Student",
  "Hall Authority",
  "Maintenance Staff",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const router = Router();

/* =====================================================
   HELPERS
=====================================================*/

const parseId = (value) => {
  const n = Number(value);

  if (!Number.isInteger(n) || n <= 0) {
    throw new HttpError(400, "Invalid user ID.");
  }

  return n;
};

const isSelf = (req, id) =>
  String(req.user?.id) === String(id);

const makeTempPassword = () =>
  crypto.randomBytes(9).toString("base64url");

function validateUser({ fullName, email, role, status }) {
  if (!fullName || !fullName.trim()) {
    throw new HttpError(400, "Full name is required.");
  }

  if (!EMAIL_RE.test(email || "")) {
    throw new HttpError(400, "A valid email is required.");
  }

  if (!ROLES.includes(role)) {
    throw new HttpError(400, "Invalid role.");
  }

  if (!STATUSES.includes(status)) {
    throw new HttpError(400, "Invalid status.");
  }
}

// Frontend sends hall NAME; database stores hall_id.
async function resolveHallId(role, hallName) {
  if (!ROLES_WITH_HALL.includes(role)) {
    return null;
  }

  if (!hallName) {
    if (
      role === "Hall Authority" ||
      role === "Maintenance Staff"
    ) {
      throw new HttpError(
        400,
        `${role} must be assigned to a hall.`
      );
    }

    return null;
  }

  const [rows] = await pool.query(
    "SELECT id FROM halls WHERE name = ?",
    [hallName]
  );

  if (!rows.length) {
    throw new HttpError(
      400,
      "Selected hall does not exist."
    );
  }

  return rows[0].id;
}

async function assertEmailFree(email, exceptId = null) {
  const [rows] = await pool.query(
    `SELECT id
     FROM users
     WHERE email = ? AND id <> ?`,
    [email, exceptId ?? 0]
  );

  if (rows.length) {
    throw new HttpError(
      409,
      "A user with this email already exists."
    );
  }
}

async function sendTemporaryPasswordEmail({
  fullName,
  email,
  temporaryPassword,
  isReset = false,
}) {
  await sendMail({
    to: email,
    subject: isReset
      ? "Your HallMate Password Has Been Reset"
      : "Your HallMate Account Credentials",

    text: `Hello ${fullName},

${
  isReset
    ? "Your HallMate password has been reset by the administrator."
    : "Your HallMate account has been created successfully."
}

Login email: ${email}
Temporary password: ${temporaryPassword}

Please log in to HallMate and change your password immediately.

Regards,
HallMate Administration`,
  });
}

/* =====================================================
   GET ALL USERS
   GET /admin/users
=====================================================*/

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const page = Math.max(
      parseInt(req.query.page, 10) || 1,
      1
    );

    const pageSize = Math.min(
      Math.max(
        parseInt(req.query.pageSize, 10) || 6,
        1
      ),
      100
    );

    const { role, status, hall, search } = req.query;

    const where = [];
    const params = [];

    if (role && ROLES.includes(role)) {
      where.push("u.role = ?");
      params.push(role);
    }

    if (status && STATUSES.includes(status)) {
      where.push("u.status = ?");
      params.push(status);
    }

    if (hall) {
      where.push("h.name = ?");
      params.push(hall);
    }

    if (search && search.trim()) {
      where.push(
        "(u.full_name LIKE ? OR u.email LIKE ?)"
      );

      const q = `%${search.trim()}%`;
      params.push(q, q);
    }

    const whereSql = where.length
      ? `WHERE ${where.join(" AND ")}`
      : "";

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM users u
       LEFT JOIN halls h ON h.id = u.hall_id
       ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `${USER_SELECT}
       ${whereSql}
       ORDER BY u.created_at DESC, u.id DESC
       LIMIT ? OFFSET ?`,
      [
        ...params,
        pageSize,
        (page - 1) * pageSize,
      ]
    );

    res.json({
      items: rows.map(userOut),
      total,
      page,
      pageSize,
      totalPages: Math.max(
        1,
        Math.ceil(total / pageSize)
      ),
    });
  })
);

/* =====================================================
   GET SINGLE USER
   GET /admin/users/:id
=====================================================*/

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    const user = await findUser(id);

    if (!user) {
      throw new HttpError(404, "User not found.");
    }

    res.json(userOut(user));
  })
);

/* =====================================================
   CREATE USER
   POST /admin/users
=====================================================*/

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = req.body || {};

    const fullName = (body.fullName || "").trim();

    const email = (body.email || "")
      .trim()
      .toLowerCase();

    const role = body.role;
    const status = body.status || "Active";

    // Phone is not required by the Admin form.
    // Keep the database's existing default value.
    const phone = (body.phone || "").trim();

    const designation =
      role === "Hall Authority"
        ? (body.designation || "").trim()
        : "";

    const speciality =
      role === "Maintenance Staff"
        ? (body.speciality || "").trim()
        : "";

    validateUser({
      fullName,
      email,
      role,
      status,
    });

    if (role === "Hall Authority" && !designation) {
      throw new HttpError(
        400,
        "Designation is required."
      );
    }

    if (role === "Maintenance Staff" && !speciality) {
      throw new HttpError(
        400,
        "Speciality is required."
      );
    }

    await assertEmailFree(email);

    const hallId = await resolveHallId(
      role,
      body.hall
    );

    const temporaryPassword = makeTempPassword();

    const passwordHash = await bcrypt.hash(
      temporaryPassword,
      10
    );

    const [result] = await pool.query(
      `INSERT INTO users
       (
         full_name,
         email,
         password_hash,
         role,
         hall_id,
         status,
         phone,
         designation,
         speciality,
         must_change_password
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        fullName,
        email,
        passwordHash,
        role,
        hallId,
        status,
        phone,
        designation,
        speciality,
      ]
    );

    const userId = result.insertId;

    // Send credentials before reporting successful creation.
    try {
      await sendTemporaryPasswordEmail({
        fullName,
        email,
        temporaryPassword,
      });
    } catch (err) {
      console.error(
        "Account email failed:",
        err.message
      );

      // Remove the newly created account if email fails.
      await pool.query(
        "DELETE FROM users WHERE id = ?",
        [userId]
      );

      throw new HttpError(
        500,
        "Account creation failed because the email could not be sent. Please check SMTP configuration."
      );
    }

    await logAction(
      req,
      "User Created",
      String(userId),
      `Created ${role} account for ${fullName}`
    );

    const created = await findUser(userId);

    res.status(201).json({
      ...userOut(created),
      message:
        "User created and temporary password sent successfully.",
    });
  })
);

/* =====================================================
   UPDATE USER
   PUT /admin/users/:id
=====================================================*/

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    const existing = await findUser(id);

    if (!existing) {
      throw new HttpError(404, "User not found.");
    }

    const body = req.body || {};

    const fullName = (
      body.fullName ?? existing.full_name
    ).trim();

    const email = (
      body.email ?? existing.email
    ).trim().toLowerCase();

    const role = body.role ?? existing.role;
    const status = body.status ?? existing.status;

    // Preserve existing phone if the frontend does not send it.
    const phone = (
      body.phone ?? existing.phone ?? ""
    ).trim();

    const designation =
      role === "Hall Authority"
        ? String(
            body.designation ??
              (
                existing.role === role
                  ? existing.designation
                  : ""
              ) ??
              ""
          ).trim()
        : "";

    const speciality =
      role === "Maintenance Staff"
        ? String(
            body.speciality ??
              (
                existing.role === role
                  ? existing.speciality
                  : ""
              ) ??
              ""
          ).trim()
        : "";

    validateUser({
      fullName,
      email,
      role,
      status,
    });

    if (role === "Hall Authority" && !designation) {
      throw new HttpError(
        400,
        "Designation is required."
      );
    }

    if (role === "Maintenance Staff" && !speciality) {
      throw new HttpError(
        400,
        "Speciality is required."
      );
    }

    if (
      isSelf(req, id) &&
      (
        role !== existing.role ||
        status !== "Active"
      )
    ) {
      throw new HttpError(
        400,
        "You cannot change your own role or deactivate your own account."
      );
    }

    await assertEmailFree(email, id);

    const hallId = await resolveHallId(
      role,
      body.hall ?? existing.hall_name
    );

    await pool.query(
      `UPDATE users
       SET
         full_name = ?,
         email = ?,
         role = ?,
         hall_id = ?,
         status = ?,
         phone = ?,
         designation = ?,
         speciality = ?
       WHERE id = ?`,
      [
        fullName,
        email,
        role,
        hallId,
        status,
        phone,
        designation,
        speciality,
        id,
      ]
    );

    if (role !== existing.role) {
      await logAction(
        req,
        "Role Changed",
        String(id),
        `Changed ${fullName} from ${existing.role} to ${role}`
      );
    }

    if (status !== existing.status) {
      await logAction(
        req,
        status === "Active"
          ? "User Activated"
          : "User Deactivated",
        String(id),
        `${
          status === "Active"
            ? "Activated"
            : "Deactivated"
        } account for ${fullName}`
      );
    }

    await logAction(
      req,
      "User Updated",
      String(id),
      `Updated account details for ${fullName}`
    );

    res.json(userOut(await findUser(id)));
  })
);

/* =====================================================
   CHANGE USER STATUS
   PATCH /admin/users/:id/status
=====================================================*/

router.patch(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    const existing = await findUser(id);

    if (!existing) {
      throw new HttpError(404, "User not found.");
    }

    const next =
      req.body?.status ??
      (
        existing.status === "Active"
          ? "Inactive"
          : "Active"
      );

    if (!STATUSES.includes(next)) {
      throw new HttpError(400, "Invalid status.");
    }

    if (isSelf(req, id) && next !== "Active") {
      throw new HttpError(
        400,
        "You cannot deactivate your own account."
      );
    }

    await pool.query(
      "UPDATE users SET status = ? WHERE id = ?",
      [next, id]
    );

    await logAction(
      req,
      next === "Active"
        ? "User Activated"
        : "User Deactivated",
      String(id),
      `${
        next === "Active"
          ? "Activated"
          : "Deactivated"
      } account for ${existing.full_name}`
    );

    res.json(userOut(await findUser(id)));
  })
);

/* =====================================================
   RESET USER PASSWORD
   POST /admin/users/:id/reset-password
=====================================================*/

router.post(
  "/:id/reset-password",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    const existing = await findUser(id);

    if (!existing) {
      throw new HttpError(404, "User not found.");
    }

    const temporaryPassword = makeTempPassword();

    const passwordHash = await bcrypt.hash(
      temporaryPassword,
      10
    );

    await pool.query(
      `UPDATE users
       SET password_hash = ?, must_change_password = 1
       WHERE id = ?`,
      [passwordHash, id]
    );

    try {
      await sendTemporaryPasswordEmail({
        fullName: existing.full_name,
        email: existing.email,
        temporaryPassword,
        isReset: true,
      });
    } catch (err) {
      console.error(
        "Password reset email failed:",
        err.message
      );

      throw new HttpError(
        500,
        "Password was reset, but the email could not be sent. Please check SMTP configuration."
      );
    }

    await logAction(
      req,
      "Password Reset",
      String(id),
      `Reset password for ${existing.full_name}`
    );

    res.json({
      message:
        "Password reset and temporary password sent successfully.",
    });
  })
);

/* =====================================================
   DELETE USER
   DELETE /admin/users/:id
=====================================================*/

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    const existing = await findUser(id);

    if (!existing) {
      throw new HttpError(404, "User not found.");
    }

    if (isSelf(req, id)) {
      throw new HttpError(
        400,
        "You cannot delete your own account."
      );
    }

    await pool.query(
      "DELETE FROM users WHERE id = ?",
      [id]
    );

    await logAction(
      req,
      "User Deleted",
      String(id),
      `Deleted ${existing.role} account for ${existing.full_name}`
    );

    res.json({
      message: "User deleted successfully.",
    });
  })
);

export default router;
