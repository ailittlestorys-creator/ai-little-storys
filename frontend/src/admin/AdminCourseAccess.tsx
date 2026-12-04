import { useEffect, useMemo, useState } from "react";
import { Search, UserRound, BookOpen, ShieldCheck, ShieldOff } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

interface Student { _id: string; name: string; email: string; }
interface Course { _id: string; title: string; slug: string; isPublished: boolean; }
interface Enrollment { userId: string; courseId: string; accessSource?: "payment" | "admin"; enrolledAt: string; }
interface AccessData { students: Student[]; courses: Course[]; enrollments: Enrollment[]; }

export default function AdminCourseAccess() {
  const [data, setData] = useState<AccessData>({ students: [], courses: [], enrollments: [] });
  const [studentId, setStudentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const response = await api.get("/admin/course-access");
      setData(response.data);
    } catch {
      toast.error("Failed to load course access data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const students = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.students.filter((student) => !term || student.name.toLowerCase().includes(term) || student.email.toLowerCase().includes(term));
  }, [data.students, search]);

  const grant = async () => {
    if (!studentId || !courseId) return toast.error("Select a student and course");
    setSaving(true);
    try {
      await api.post("/admin/course-access/grant", { userId: studentId, courseId });
      toast.success("Course access granted");
      await load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Unable to grant access");
    } finally { setSaving(false); }
  };

  const revoke = async (userId: string, selectedCourseId: string) => {
    if (!window.confirm("Revoke this admin-granted course access?")) return;
    try {
      await api.post("/admin/course-access/revoke", { userId, courseId: selectedCourseId });
      toast.success("Course access revoked");
      await load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Unable to revoke access");
    }
  };

  const courseName = (id: string) => data.courses.find((course) => course._id === id)?.title || "Course";
  const studentName = (id: string) => data.students.find((student) => student._id === id)?.name || "Student";

  if (loading) return <div className="admin-page">Loading course access...</div>;

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div><h1>Grant Course Access</h1><p>Give selected students lifetime access without a payment.</p></div>
      </div>

      <div className="content-box">
        <h2>Assign a Course</h2>
        <label htmlFor="access-student">Student</label>
        <input id="access-student" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student by name or email" />
        <select value={studentId} onChange={(e) => setStudentId(e.target.value)} style={{ width: "100%", margin: "10px 0 18px", padding: 12 }}>
          <option value="">Select student</option>
          {students.map((student) => <option key={student._id} value={student._id}>{student.name} — {student.email}</option>)}
        </select>

        <label htmlFor="access-course">Course</label>
        <select id="access-course" value={courseId} onChange={(e) => setCourseId(e.target.value)} style={{ width: "100%", margin: "10px 0 18px", padding: 12 }}>
          <option value="">Select course</option>
          {data.courses.map((course) => <option key={course._id} value={course._id}>{course.title}{course.isPublished ? "" : " (Unpublished)"}</option>)}
        </select>
        <button type="button" className="admin-submit" disabled={saving || !studentId || !courseId} onClick={grant}>{saving ? "Granting..." : "Grant Lifetime Access"}</button>
      </div>

      <div className="content-box">
        <h2>Active Course Access</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="student-table">
            <thead><tr><th>Student</th><th>Course</th><th>Access Type</th><th>Granted Date</th><th>Action</th></tr></thead>
            <tbody>
              {data.enrollments.length === 0 ? <tr><td colSpan={5}>No active course access found.</td></tr> : data.enrollments.map((item) => (
                <tr key={item.userId + item.courseId}>
                  <td>{studentName(item.userId)}</td>
                  <td>{courseName(item.courseId)}</td>
                  <td>{item.accessSource === "admin" ? "Admin granted" : "Purchased"}</td>
                  <td>{item.enrolledAt ? new Date(item.enrolledAt).toLocaleDateString() : "—"}</td>
                  <td>{item.accessSource === "admin" ? <button type="button" className="delete-button" onClick={() => revoke(item.userId, item.courseId)}><ShieldOff size={15} /> Revoke</button> : <span>Protected purchase</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: "#64748b", fontSize: 13, marginTop: 12 }}>Purchased enrollments are protected and cannot be revoked from this section.</p>
      </div>
    </div>
  );
}
