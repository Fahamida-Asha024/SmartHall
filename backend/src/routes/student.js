
import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import { pool } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { notifyHallAuthorities } from "../utils/notify.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const uploadDir = path.join(
  __dirname,
  "..",
  "..",
  "uploads",
  "complaints"
);

fs.mkdirSync(uploadDir, { recursive: true });

// ------------------------------------------
// MULTER CONFIGURATION
// ------------------------------------------

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,

    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const rand = Math.round(Math.random() * 1e6);

      cb(
        null,
        `c-${req.user.id}-${Date.now()}-${rand}${ext}`
      );
    },
  }),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 4,
  },

  fileFilter: (_req, file, cb) => {
    if (
      ["image/jpeg", "image/png", "image/webp"].includes(
        file.mimetype
      )
    ) {
      cb(null, true);
    } else {
      cb(
        new HttpError(
          400,
          "Only JPG, PNG or WEBP images are allowed."
        )
      );
    }
  },
});

const uploadImages = (req, res, next) => {
  upload.array("images", 4)(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Each image must be under 5 MB."
          : "You can upload up to 4 images.";

      return next(new HttpError(400, message));
    }

    next(err);
  });
};

// ------------------------------------------
// FILE CLEANUP
// ------------------------------------------

const removeFiles = (files = []) => {
  files.forEach((file) => {
    fs.unlink(file.path, (err) => {
      if (err && err.code !== "ENOENT") {
        console.error("File cleanup failed:", err.message);
      }
    });
  });
};

// ------------------------------------------
// ROUTER
// ------------------------------------------

const router = Router();

// ------------------------------------------
// STUDENT DASHBOARD
// ------------------------------------------

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const studentId = req.user.id;

    const [rows] = await pool.query(
      `SELECT status, COUNT(*) AS count
       FROM complaints
       WHERE student_id = ?
       GROUP BY status`,
      [studentId]
    );

    const counts = {
      total: 0,
      pending: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      reopened: 0,
    };

    rows.forEach((row) => {
      const count = Number(row.count);

      counts.total += count;

      if (row.status === "Pending") {
        counts.pending += count;
      }

      if (
        ["Assigned", "In Progress"].includes(row.status)
      ) {
        counts.inProgress += count;
      }

      if (row.status === "Resolved") {
        counts.resolved += count;
      }

      if (row.status === "Closed") {
        counts.closed += count;
      }

      if (row.status === "Reopened") {
        counts.reopened += count;
      }
    });

    res.json({ counts });
  })
);

// ------------------------------------------
// GET STUDENT COMPLAINTS
// ------------------------------------------

router.get(
  "/complaints",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT *
       FROM complaints
       WHERE student_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json(rows);
  })
);

// ------------------------------------------
// SUBMIT COMPLAINT
// ------------------------------------------

router.post(
  "/complaints",
  uploadImages,
  asyncHandler(async (req, res) => {
    const files = req.files || [];

    const {
      title,
      category,
      priority,
      description,
    } = req.body;

    // Validate required fields
    if (!title || !category || !description) {
      removeFiles(files);

      throw new HttpError(
        400,
        "Title, category and description are required."
      );
    }

    // Validate student information
    if (!req.user?.id) {
      removeFiles(files);

      throw new HttpError(
        401,
        "Please log in again."
      );
    }

    const studentId = req.user.id;
    const hallId = req.user.hall_id;

    if (!hallId) {
      removeFiles(files);

      throw new HttpError(
        400,
        "Your account is not assigned to a hall. Please contact the administrator."
      );
    }

    const complaintPriority = priority || "Medium";

    const code = `CMP-${new Date()
      .getFullYear()}-${Date.now()
      .toString()
      .slice(-6)}`;

    let connection;
    let transactionStarted = false;

    try {
      connection = await pool.getConnection();

      await connection.beginTransaction();
      transactionStarted = true;

      // 1. Insert complaint
      const [result] = await connection.query(
        `INSERT INTO complaints
        (
          complaint_code,
          title,
          category,
          priority,
          status,
          description,
          hall_id,
          student_id
        )
        VALUES (?, ?, ?, ?, 'Pending', ?, ?, ?)`,
        [
          code,
          title,
          category,
          complaintPriority,
          description,
          hallId,
          studentId,
        ]
      );

      const complaintId = result.insertId;

      console.log("Complaint created:", {
        complaintId,
        studentId,
        hallId,
      });

      // 2. Insert attachments
      if (files.length > 0) {
        const attachmentValues = files.map((file) => [
          complaintId,
          `/uploads/complaints/${file.filename}`,
        ]);

        await connection.query(
          `INSERT INTO complaint_attachments
          (complaint_id, file_url)
          VALUES ?`,
          [attachmentValues]
        );
      }

      // 3. Commit complaint and attachments
      await connection.commit();
      transactionStarted = false;

      // 4. Notify Hall Authorities
      // Notification failure will not undo the complaint.
      const notifiedCount = await notifyHallAuthorities(
        hallId,
        {
          type:
            complaintPriority === "High" ||
            complaintPriority === "Urgent"
              ? "highPriority"
              : "newComplaint",

          title: "New complaint submitted",

          message: `${req.user.full_name} submitted "${title}" (${category}, ${complaintPriority} priority).`,

          complaintId,
        }
      );

      console.log("Complaint notification result:", {
        complaintId,
        hallId,
        notifiedCount,
      });

      // 5. Return success
      res.status(201).json({
        message: "Complaint submitted successfully",
        id: complaintId,
        code,
        notificationsSent: notifiedCount,
      });

    } catch (err) {
      // Roll back database changes if transaction is active
      if (connection && transactionStarted) {
        await connection.rollback();
      }

      // Remove uploaded files after failed submission
      removeFiles(files);

      console.error("Complaint submission failed:", err);

      throw err;

    } finally {
      if (connection) {
        connection.release();
      }
    }
  })
);

// ------------------------------------------
// GET SINGLE COMPLAINT DETAILS
// ------------------------------------------

router.get(
  "/complaints/:id",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT *
       FROM complaints
       WHERE id = ? AND student_id = ?`,
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      throw new HttpError(
        404,
        "Complaint not found."
      );
    }

    const [files] = await pool.query(
      `SELECT file_url
       FROM complaint_attachments
       WHERE complaint_id = ?
       ORDER BY id`,
      [req.params.id]
    );

    res.json({
      ...rows[0],
      attachments: files.map((file) => file.file_url),
    });
  })
);

export default router;
