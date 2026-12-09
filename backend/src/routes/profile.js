
import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import {
  createHmac,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { protect } from "../middleware/auth.js";
import { sendMail } from "../utils/mailer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const uploadDir = path.join(
  __dirname,
  "..",
  "..",
  "uploads",
  "avatars"
);

fs.mkdirSync(uploadDir, { recursive: true });

const router = Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `user-${req.user.id}-${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (
      ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(new HttpError(400, "Only JPG, PNG or WEBP images are allowed."));
    }
  },
});

const passwordOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    message: "Too many OTP requests. Please try again later.",
  },
});

router.use(protect);

// ==========================================
// GET /profile
// Get logged-in user's profile
// ==========================================

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT
          u.id,
          u.full_name,
          u.email,
          u.role,
          u.phone,
          u.designation,
          u.speciality,
          u.hall_id,
          u.profile_picture,
          h.name AS hall_name,
          sp.student_id,
          sp.session,
          sp.department,
          sp.block,
          sp.room_number
       FROM users u
       LEFT JOIN halls h ON u.hall_id = h.id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       WHERE u.id = ?`,
      [req.user.id]
    );

    if (!rows.length) {
      throw new HttpError(404, "User not found.");
    }

    res.json(rows[0]);
  })
);

// ==========================================
// PUT /profile
// Update phone number
// ==========================================

router.put(
  "/",
  asyncHandler(async (req, res) => {
    const phone = String(req.body.phone || "").trim();

    if (phone && !/^01\d{9}$/.test(phone)) {
      throw new HttpError(
        400,
        "Phone must be 11 digits and start with 01."
      );
    }

    await pool.query(
      "UPDATE users SET phone = ? WHERE id = ?",
      [phone, req.user.id]
    );

    res.json({
      message: "Profile updated successfully.",
    });
  })
);

// ==========================================
// POST /profile/picture
// Upload profile picture
// ==========================================

router.post(
  "/picture",
  upload.single("picture"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new HttpError(400, "No image uploaded.");
    }

    const url = `/uploads/avatars/${req.file.filename}`;

    await pool.query(
      "UPDATE users SET profile_picture = ? WHERE id = ?",
      [url, req.user.id]
    );

    res.json({
      profilePicture: url,
    });
  })
);

// ==========================================
// POST /profile/change-password/request-otp
// Send OTP to registered email
// ==========================================

router.post(
  "/change-password/request-otp",
  passwordOtpLimiter,
  asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `SELECT full_name, email
       FROM users
       WHERE id = ? AND status = 'Active'`,
      [userId]
    );

    if (!rows.length) {
      throw new HttpError(404, "User not found.");
    }

    const user = rows[0];
    const secret = process.env.OTP_SECRET;

    if (!secret) {
      throw new Error("OTP_SECRET is not configured.");
    }

    // Check 60-second resend cooldown.
    const [existing] = await pool.query(
      `SELECT
          TIMESTAMPDIFF(
            SECOND,
            last_sent_at,
            UTC_TIMESTAMP()
          ) AS seconds_since_sent
       FROM password_change_otps
       WHERE user_id = ?`,
      [userId]
    );

    if (
      existing.length &&
      Number(existing[0].seconds_since_sent) < 60
    ) {
      throw new HttpError(
        429,
        "Please wait 60 seconds before requesting another OTP."
      );
    }

    // Generate secure six-digit OTP.
    const otp = String(randomInt(100000, 1000000));

    const otpHash = createHmac("sha256", secret)
      .update(`${userId}:${otp}`)
      .digest("hex");

    // Store hashed OTP.
    await pool.query(
      `INSERT INTO password_change_otps
        (user_id, otp_hash, expires_at, attempts, last_sent_at)
       VALUES (
         ?, ?,
         DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE),
         0,
         UTC_TIMESTAMP()
       )
       ON DUPLICATE KEY UPDATE
         otp_hash = VALUES(otp_hash),
         expires_at = VALUES(expires_at),
         attempts = 0,
         last_sent_at = UTC_TIMESTAMP()`,
      [userId, otpHash]
    );

    try {
      await sendMail({
        to: user.email,
        subject: "SmartHall - Password Change Verification",
        text: `Hello ${user.full_name},

Your SmartHall password change verification code is:

${otp}

This code will expire in 10 minutes.

If you did not request this password change, please ignore this email.

SmartHall Team`,
      });
    } catch (error) {
      await pool.query(
        "DELETE FROM password_change_otps WHERE user_id = ?",
        [userId]
      );

      throw error;
    }

    res.json({
      message: "Verification code sent successfully.",
      email: user.email,
    });
  })
);

// ==========================================
// POST /profile/change-password/verify
// Verify OTP and change password
// ==========================================

router.post(
  "/change-password/verify",
  asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const otp = String(req.body.otp || "").trim();
    const newPassword = String(req.body.newPassword || "");

    if (!/^\d{6}$/.test(otp)) {
      throw new HttpError(
        400,
        "Enter a valid six-digit OTP."
      );
    }

    if (
      newPassword.length < 8 ||
      newPassword.length > 72
    ) {
      throw new HttpError(
        400,
        "Password must be between 8 and 72 characters."
      );
    }

    const secret = process.env.OTP_SECRET;

    if (!secret) {
      throw new Error("OTP_SECRET is not configured.");
    }

    const connection = await pool.getConnection();
    let transactionOpen = false;

    try {
      await connection.beginTransaction();
      transactionOpen = true;

      // Lock OTP record to prevent concurrent reuse.
      const [rows] = await connection.query(
        `SELECT
            otp_hash,
            attempts,
            (expires_at <= UTC_TIMESTAMP()) AS is_expired
         FROM password_change_otps
         WHERE user_id = ?
         LIMIT 1
         FOR UPDATE`,
        [userId]
      );

      if (!rows.length) {
        throw new HttpError(
          404,
          "No verification request found. Please request a new OTP."
        );
      }

      const record = rows[0];

      if (Number(record.attempts) >= 5) {
        throw new HttpError(
          429,
          "Maximum OTP attempts exceeded. Please request a new OTP."
        );
      }

      if (Number(record.is_expired) === 1) {
        await connection.query(
          "DELETE FROM password_change_otps WHERE user_id = ?",
          [userId]
        );

        await connection.commit();
        transactionOpen = false;

        throw new HttpError(
          400,
          "OTP has expired. Please request a new one."
        );
      }

      // Verify submitted OTP.
      const submittedHash = createHmac("sha256", secret)
        .update(`${userId}:${otp}`)
        .digest();

      const storedHash = Buffer.from(
        record.otp_hash,
        "hex"
      );

      const isValid =
        storedHash.length === submittedHash.length &&
        timingSafeEqual(storedHash, submittedHash);

      if (!isValid) {
        await connection.query(
          `UPDATE password_change_otps
           SET attempts = attempts + 1
           WHERE user_id = ?`,
          [userId]
        );

        await connection.commit();
        transactionOpen = false;

        throw new HttpError(
          400,
          `Incorrect OTP. ${4 - Number(record.attempts)} attempt(s) remaining.`
        );
      }

      // Hash new password.
      const passwordHash = await bcrypt.hash(
        newPassword,
        12
      );

      // Update password.
      const [result] = await connection.query(
        `UPDATE users
         SET password_hash = ?,
             must_change_password = 0
         WHERE id = ? AND status = 'Active'`,
        [passwordHash, userId]
      );

      if (result.affectedRows !== 1) {
        throw new HttpError(
          403,
          "Your account is not active."
        );
      }

      // Delete used OTP.
      await connection.query(
        "DELETE FROM password_change_otps WHERE user_id = ?",
        [userId]
      );

      await connection.commit();
      transactionOpen = false;

      res.json({
        message: "Password changed successfully.",
      });

    } catch (error) {
      if (transactionOpen) {
        await connection.rollback();
      }

      throw error;

    } finally {
      connection.release();
    }
  })
);

export default router;
