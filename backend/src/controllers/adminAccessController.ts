import { Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import Course from "../models/Course.js";
import User from "../models/User.js";
import Enrollment from "../models/Enrollment.js";

const accessSchema = z.object({
  userId: z.string().refine((value) => mongoose.isValidObjectId(value)),
  courseId: z.string().refine(mongoose.isValidObjectId),
});

export const getCourseAccessData = async (_req: Request, res: Response) => {
  try {
    const [students, courses, enrollments] = await Promise.all([
      User.find({ role: "student", isActive: true }).select("name email").sort({ name: 1 }).lean(),
      Course.find().select("title slug isPublished").sort({ title: 1 }).lean(),
      Enrollment.find({ status: "active" }).select("userId courseId accessSource enrolledAt").lean(),
    ]);
    return res.json({ success: true, students, courses, enrollments });
  } catch (error) {
    console.error("Course access data error:", error);
    return res.status(500).json({ success: false, message: "Unable to load course access data" });
  }
};

export const grantCourseAccess = async (req: Request, res: Response) => {
  const parsed = accessSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Select a valid student and course" });
  try {
    const [student, course] = await Promise.all([
      User.findOne({ _id: parsed.data.userId, role: "student", isActive: true }),
      Course.findById(parsed.data.courseId),
    ]);
    if (!student || !course) return res.status(404).json({ success: false, message: "Student or course not found" });

    const existing = await Enrollment.findOne({ userId: student._id, courseId: course._id, status: "active" });
    if (existing) return res.status(409).json({
      success: false,
      message: existing.accessSource === "payment" ? "This student already purchased this course" : "This student already has admin-granted access",
    });

    await Enrollment.findOneAndUpdate(
      { userId: student._id, courseId: course._id },
      { $set: { status: "active", accessType: "lifetime", accessSource: "admin" }, $setOnInsert: { enrolledAt: new Date() } },
      { upsert: true, new: true, runValidators: true },
    );
    return res.json({ success: true, message: "Course access granted successfully" });
  } catch (error) {
    console.error("Grant course access error:", error);
    return res.status(500).json({ success: false, message: "Unable to grant course access" });
  }
};

export const revokeCourseAccess = async (req: Request, res: Response) => {
  const parsed = accessSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Select a valid student and course" });
  try {
    const enrollment = await Enrollment.findOneAndUpdate(
      { userId: parsed.data.userId, courseId: parsed.data.courseId, status: "active", accessSource: "admin" },
      { $set: { status: "revoked" } },
      { new: true },
    );
    if (!enrollment) return res.status(404).json({
      success: false,
      message: "No active admin-granted access found. Purchased access cannot be revoked here.",
    });
    return res.json({ success: true, message: "Admin-granted course access revoked" });
  } catch (error) {
    console.error("Revoke course access error:", error);
    return res.status(500).json({ success: false, message: "Unable to revoke course access" });
  }
};
