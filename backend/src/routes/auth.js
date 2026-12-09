
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";

import { pool } from "../config/db.js";
import { getSettings } from "../utils/settings.js";
import { userOut, findUser } from "../utils/users.js";

import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";

import {
  createHmac,
  createHash,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import { sendMail } from "../utils/mailer.js";

const router = Router();

// Login rate limiter
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    message: "Too many login attempts. Try again later.",
  },
});

// OTP request rate limiter
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    message: "Too many OTP requests. Please try again later.",
  },
});

// Account activation rate limiter
const activationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    message: "Too many activation attempts. Please try again later.",
  },
});

/**
 * POST /auth/login
 * Body: { email, password }
 */
router.post(
  "/login",
  loginLimiter,
  asyncHandler(async (req, res) => {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    const password = String(req.body.password || "");

    const [rows] = await pool.query(
      `SELECT
        id,
        password_hash,
        status,
        account_activated,
        role
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email]
    );

    const row = rows[0];

    if (!row) {
      throw new HttpError(401, "Invalid email or password.");
    }

    // Staff must activate their account before logging in.
    if (Number(row.account_activated) !== 1) {
      throw new HttpError(
        403,
        "Your account is not activated. Please use the activation link sent to your email."
      );
    }

    const ok = await bcrypt.compare(
      password,
      row.password_hash
    );

    if (!ok) {
      throw new HttpError(401, "Invalid email or password.");
    }

    if (row.status !== "Active") {
      throw new HttpError(403, "This account is deactivated.");
    }

    await pool.query(
      "UPDATE users SET last_active = UTC_TIMESTAMP() WHERE id = ?",
      [row.id]
    );

    const { account } = await getSettings();

    const token = jwt.sign(
      { sub: String(row.id) },
      process.env.JWT_SECRET,
      {
        expiresIn: `${account.sessionTimeoutMinutes}m`,
      }
    );

    res.json({
      token,
      user: userOut(await findUser(row.id)),
    });
  })
);

/**
 * POST /auth/activate-account
 *
 * Body: { token, password }
 *
 * Staff opens the activation link and creates their password.
 */
router.post(
  "/activate-account",
  activationLimiter,
  asyncHandler(async (req, res) => {
    const token = String(req.body.token || "").trim();
    const password = String(req.body.password || "");

    // Validate token
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      throw new HttpError(
        400,
        "Invalid activation link."
      );
    }

    // Validate password
    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new HttpError(
        400,
        "Password must be at least 8 characters and no more than 72 bytes."
      );
    }

    // Hash the token before database lookup.
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const connection = await pool.getConnection();
    let transactionOpen = false;

    try {
      await connection.beginTransaction();
      transactionOpen = true;

      // Lock the account to prevent simultaneous token reuse.
      const [rows] = await connection.query(
        `SELECT
          id,
          role,
          status,
          account_activated,
          activation_token_expires,
          (
            activation_token_expires <= UTC_TIMESTAMP()
          ) AS is_expired
         FROM users
         WHERE activation_token_hash = ?
         LIMIT 1
         FOR UPDATE`,
        [tokenHash]
      );

      if (!rows.length) {
        throw new HttpError(
          400,
          "Invalid or already used activation link."
        );
      }

      const user = rows[0];

      if (
        user.role !== "Hall Authority" &&
        user.role !== "Maintenance Staff"
      ) {
        throw new HttpError(
          400,
          "This account cannot use staff activation."
        );
      }

      if (Number(user.account_activated) === 1) {
        throw new HttpError(
          400,
          "This account has already been activated."
        );
      }

      if (!user.activation_token_expires ||
          Number(user.is_expired) === 1) {
        throw new HttpError(
          400,
          "Your activation link has expired. Please contact the administrator."
        );
      }

      if (user.status !== "Active") {
        throw new HttpError(
          403,
          "Your account is currently inactive. Please contact the administrator."
        );
      }

      // Hash the password.
      const passwordHash = await bcrypt.hash(password, 12);

      // Activate account and invalidate the token.
      await connection.query(
        `UPDATE users
         SET password_hash = ?,
             account_activated = 1,
             activation_token_hash = NULL,
             activation_token_expires = NULL,
             must_change_password = 0
         WHERE id = ?`,
        [passwordHash, user.id]
      );

      await connection.commit();
      transactionOpen = false;

      res.status(200).json({
        message: "Your account has been activated successfully. You can now log in.",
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

/**
 * POST /auth/register/request-otp
 * Body: { studentId, email }
 */
router.post(
  "/register/request-otp",
  otpRequestLimiter,
  asyncHandler(async (req, res) => {
    const studentId = String(req.body.studentId || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!studentId || !email) {
      throw new HttpError(
        400,
        "Student ID and email are required."
      );
    }

    if (studentId.length > 50) {
      throw new HttpError(400, "Invalid student ID.");
    }

    if (!/^[^\s@]+@student\.sust\.edu$/i.test(email)) {
      throw new HttpError(
        400,
        "Please use your SUST student email address."
      );
    }

    const [existingEmail] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existingEmail.length) {
      throw new HttpError(
        409,
        "This email is already registered."
      );
    }

    const [existingStudent] = await pool.query(
      "SELECT id FROM student_profiles WHERE student_id = ?",
      [studentId]
    );

    if (existingStudent.length) {
      throw new HttpError(
        409,
        "This student ID is already registered."
      );
    }

    const [pending] = await pool.query(
      `SELECT email, student_id,
              TIMESTAMPDIFF(
                SECOND,
                last_sent_at,
                UTC_TIMESTAMP()
              ) AS seconds_since_sent
       FROM email_verifications
       WHERE email = ? OR student_id = ?
       LIMIT 1`,
      [email, studentId]
    );

    if (pending.length) {
      const record = pending[0];

      if (
        record.email !== email ||
        record.student_id !== studentId
      ) {
        throw new HttpError(
          409,
          "This email or student ID is associated with another pending verification."
        );
      }

      if (Number(record.seconds_since_sent) < 60) {
        throw new HttpError(
          429,
          "Please wait 60 seconds before requesting another OTP."
        );
      }
    }

    const otp = String(randomInt(100000, 1000000));

    const secret = process.env.OTP_SECRET;

    if (!secret) {
      throw new Error("OTP_SECRET is not configured.");
    }

    const otpHash = createHmac("sha256", secret)
      .update(`${email}:${studentId}:${otp}`)
      .digest("hex");

    await pool.query(
      `INSERT INTO email_verifications
        (
          email,
          student_id,
          otp_hash,
          expires_at,
          attempts,
          last_sent_at,
          verified_at
        )
       VALUES (
          ?, ?, ?,
          DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE),
          0,
          UTC_TIMESTAMP(),
          NULL
       )
       ON DUPLICATE KEY UPDATE
         otp_hash = VALUES(otp_hash),
         expires_at = VALUES(expires_at),
         attempts = 0,
         last_sent_at = UTC_TIMESTAMP(),
         verified_at = NULL`,
      [email, studentId, otpHash]
    );

    await sendMail({
      to: email,
      subject: "SmartHall - Email Verification",
      text: `Hello,

Your SmartHall email verification code is:

${otp}

This code will expire in 10 minutes.

If you did not request this code, please ignore this email.

SmartHall Team`,
    });

    res.status(200).json({
      message: "Verification code sent successfully.",
    });
  })
);

/**
 * POST /auth/register/verify-otp
 * Body: { studentId, email, otp }
 */
router.post(
  "/register/verify-otp",
  asyncHandler(async (req, res) => {
    const studentId = String(req.body.studentId || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();

    if (!studentId || !email || !otp) {
      throw new HttpError(
        400,
        "Student ID, email and OTP are required."
      );
    }

    if (!/^\d{6}$/.test(otp)) {
      throw new HttpError(
        400,
        "OTP must be exactly six digits."
      );
    }

    if (!/^[^\s@]+@student\.sust\.edu$/i.test(email)) {
      throw new HttpError(
        400,
        "Invalid SUST student email."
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

      const [rows] = await connection.query(
        `SELECT
            email,
            student_id,
            otp_hash,
            attempts,
            verified_at,
            (expires_at <= UTC_TIMESTAMP()) AS is_expired
         FROM email_verifications
         WHERE email = ? AND student_id = ?
         LIMIT 1
         FOR UPDATE`,
        [email, studentId]
      );

      if (!rows.length) {
        throw new HttpError(
          404,
          "No verification request found. Please request a new OTP."
        );
      }

      const record = rows[0];

      if (record.verified_at) {
        throw new HttpError(
          409,
          "This email has already been verified."
        );
      }

      if (Number(record.attempts) >= 5) {
        throw new HttpError(
          429,
          "Maximum OTP attempts exceeded. Please request a new OTP."
        );
      }

      if (Number(record.is_expired) === 1) {
        throw new HttpError(
          400,
          "OTP has expired. Please request a new one."
        );
      }

      const submittedHash = createHmac("sha256", secret)
        .update(`${email}:${studentId}:${otp}`)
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
          `UPDATE email_verifications
           SET attempts = attempts + 1
           WHERE email = ? AND student_id = ?`,
          [email, studentId]
        );

        const remainingAttempts =
          4 - Number(record.attempts);

        await connection.commit();
        transactionOpen = false;

        throw new HttpError(
          400,
          `Incorrect OTP. ${remainingAttempts} attempt(s) remaining.`
        );
      }

      await connection.query(
        `UPDATE email_verifications
         SET verified_at = UTC_TIMESTAMP()
         WHERE email = ? AND student_id = ?`,
        [email, studentId]
      );

      await connection.commit();
      transactionOpen = false;

      res.status(200).json({
        message: "Email verified successfully.",
        verified: true,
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

/**
 * POST /auth/register
 * Creates a student account after email verification.
 */
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const fullName = String(req.body.fullName || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const phone = String(req.body.phone || "").trim();
    const studentId = String(req.body.studentId || "").trim();
    const session = String(req.body.session || "").trim();
    const department = String(req.body.department || "").trim();
    const block = String(req.body.block || "").trim();
    const roomNumber = String(req.body.roomNumber || "").trim();

    const hallId =
      req.body.hallId === undefined ||
      req.body.hallId === null ||
      req.body.hallId === ""
        ? null
        : Number(req.body.hallId);

    if (
      !fullName ||
      !email ||
      !password ||
      !phone ||
      !studentId ||
      !session ||
      !department ||
      !block ||
      !roomNumber
    ) {
      throw new HttpError(
        400,
        "Please provide all required registration fields."
      );
    }

    if (
      fullName.length > 100 ||
      email.length > 150 ||
      studentId.length > 50 ||
      phone.length > 20 ||
      session.length > 20 ||
      department.length > 120 ||
      block.length > 30 ||
      roomNumber.length > 20
    ) {
      throw new HttpError(
        400,
        "One or more fields exceed the allowed length."
      );
    }

    if (!/^[^\s@]+@student\.sust\.edu$/i.test(email)) {
      throw new HttpError(
        400,
        "Please use your SUST student email."
      );
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new HttpError(
        400,
        "Password must be at least 8 characters and no more than 72 bytes."
      );
    }

    if (
      hallId !== null &&
      (!Number.isSafeInteger(hallId) || hallId <= 0)
    ) {
      throw new HttpError(
        400,
        "Invalid hall selection."
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const connection = await pool.getConnection();
    let transactionOpen = false;

    try {
      await connection.beginTransaction();
      transactionOpen = true;

      const [verification] = await connection.query(
        `SELECT email, student_id, verified_at
         FROM email_verifications
         WHERE email = ? AND student_id = ?
         LIMIT 1
         FOR UPDATE`,
        [email, studentId]
      );

      if (
        !verification.length ||
        !verification[0].verified_at
      ) {
        throw new HttpError(
          403,
          "Please verify your university email before registering."
        );
      }

      const [existingEmail] = await connection.query(
        "SELECT id FROM users WHERE email = ? LIMIT 1",
        [email]
      );

      if (existingEmail.length) {
        throw new HttpError(
          409,
          "This email is already registered."
        );
      }

      const [existingStudent] = await connection.query(
        "SELECT id FROM student_profiles WHERE student_id = ? LIMIT 1",
        [studentId]
      );

      if (existingStudent.length) {
        throw new HttpError(
          409,
          "This student ID is already registered."
        );
      }

      if (hallId !== null) {
        const [hall] = await connection.query(
          "SELECT id FROM halls WHERE id = ? LIMIT 1",
          [hallId]
        );

        if (!hall.length) {
          throw new HttpError(
            400,
            "Selected hall does not exist."
          );
        }
      }

      const [userResult] = await connection.query(
        `INSERT INTO users
          (
            full_name,
            email,
            password_hash,
            role,
            hall_id,
            status,
            phone,
            designation
          )
         VALUES (?, ?, ?, 'Student', ?, 'Active', ?, 'Student')`,
        [
          fullName,
          email,
          passwordHash,
          hallId,
          phone,
        ]
      );

      const userId = userResult.insertId;

      await connection.query(
        `INSERT INTO student_profiles
          (
            user_id,
            student_id,
            session,
            department,
            block,
            room_number
          )
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          studentId,
          session,
          department,
          block,
          roomNumber,
        ]
      );

      await connection.query(
        `DELETE FROM email_verifications
         WHERE email = ? AND student_id = ?`,
        [email, studentId]
      );

      await connection.commit();
      transactionOpen = false;

      res.status(201).json({
        message: "Student account created successfully.",
        userId,
      });

    } catch (error) {
      if (transactionOpen) {
        await connection.rollback();
      }

      if (error.code === "ER_DUP_ENTRY") {
        throw new HttpError(
          409,
          "This email or student ID is already registered."
        );
      }

      throw error;

    } finally {
      connection.release();
    }
  })
);

export default router;
