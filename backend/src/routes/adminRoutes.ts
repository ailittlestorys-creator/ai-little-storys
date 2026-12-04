import { Router } from "express";
import {
  createCourse, getAdminCourses, updateCourse, deleteCourse,
  getDashboardStats, getStudentEmailLists,
} from "../controllers/adminController.js";
import {
  getCourseAccessData, grantCourseAccess, revokeCourseAccess,
} from "../controllers/adminAccessController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect, adminOnly);

router.get("/stats", getDashboardStats);
router.get("/courses", getAdminCourses);
router.get("/students/emails", getStudentEmailLists);
router.get("/course-access", getCourseAccessData);
router.post("/course-access/grant", grantCourseAccess);
router.post("/course-access/revoke", revokeCourseAccess);
router.post("/courses", createCourse);
router.put("/courses/:id", updateCourse);
router.delete("/courses/:id", deleteCourse);

export default router;
