import React, { useState, useEffect, useMemo } from "react";
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from "recharts";
import {
  LayoutGrid, TrendingUp, ClipboardCheck, UserCheck, Users,
  BookOpen, CalendarDays, FileBarChart, UserCircle2, LogOut,
  Search, ChevronRight, Loader2, UserCog, FileClock, Newspaper,
  ChevronsLeft, ChevronsRight, UserPlus, Inbox, Megaphone, FileDown, IdCard,
  Eye, EyeOff
} from "lucide-react";
import {
  getDashboardStats, getStudentAttendance, getTeacherAttendance,
  getIncomeData, getEarnings, getAdminClasses, getAdminSchedule,
  getStudentAccounts, getTeacherAccounts, getAdminAccounts,
  getEnrollments, getContact, getReports, getAdminNotifications, getAdminClassStudents
} from "../../services/endpoints";
import LogoutModal from "../../components/common/LogoutModal";
import UserManagement from "./UserManagement";
import CourseManagement from "./CourseManagement";
import NewsManagement from "./NewsManagement";
import AuditLog from "./AuditLog";
import EnrollmentManagement from "./EnrollmentManagement";
import Progression from "./Progression";
import StudentRecords from "./StudentRecords";
import StudentCardManager from "./StudentCardManager";
import ContactInbox from "./ContactInbox";
import ReportPage from "./ReportPage";
import ScheduleBuilder from "./ScheduleBuilder";
import NotificationsCenter from "./NotificationsCenter";
import { useLanguage } from "../../context/LanguageContext";
import { useActiveTab } from "../../hooks/useActiveTab";

const NAV = [
  {
    label: "Setting",
    items: [
      { key: "overview", label: "Overview", icon: LayoutGrid },
      { key: "income", label: "Amount Income", icon: TrendingUp },
    ],
  },
  {
    label: "Attendances",
    items: [
      { key: "student-att", label: "Student Attendance", icon: ClipboardCheck },
      { key: "teacher-att", label: "Teacher Attendance", icon: UserCheck },
    ],
  },
  {
    label: "About Students",
    items: [
      { key: "students", label: "Students", icon: Users },
      { key: "classes", label: "Classes", icon: BookOpen },
      { key: "schedule", label: "Schedule Table", icon: CalendarDays },
      { key: "report", label: "Report", icon: FileBarChart },
      { key: "progression", label: "Progression", icon: TrendingUp },
      { key: "cards", label: "Student Cards", icon: IdCard },
    ],
  },
  {
    label: "Account",
    items: [
      { key: "student-acc", label: "Student Account", icon: UserCircle2 },
      { key: "teacher-acc", label: "Teacher Account", icon: UserCircle2 },
      { key: "admin-acc", label: "Admin Account", icon: UserCircle2 },
      { key: "user-mgmt", label: "User Management", icon: UserCog },
    ],
  },
  {
    label: "Management",
    items: [
      { key: "courses", label: "Courses", icon: BookOpen },
      { key: "news", label: "News", icon: Newspaper },
      { key: "enrollments", label: "Enrollments", icon: UserPlus, badge: 3 },
      { key: "contact", label: "Contact Inbox", icon: Inbox, badge: 4 },
      { key: "notifications", label: "Notifications", icon: Megaphone },
      { key: "audit-log", label: "Audit Log", icon: FileClock },
    ],
  },
];

function attColor(pct) {
  if (pct >= 90) return "#2E9E6C";
  if (pct >= 70) return "#D69A1E";
  return "#D2483C";
}

function StatTile({ title, value, color }) {
  return (
    <div className="stat-tile">
      <div className="stat-tile-title">{title}</div>
      <div className="stat-tile-value" style={{ color }}>{value}</div>
    </div>
  );
}

function PersonCard({ person, kind }) {
  const { t } = useLanguage();
  const color = attColor(person.att);
  return (
    <div className="person-card">
      <div className="person-card-head">
        <div className="person-avatar"><UserCircle2 size={30} strokeWidth={1.4} /></div>
      </div>
      <div className="person-card-body">
        <div className="person-name"><span className="label">{t("Username:")}</span> {person.name}</div>
        <div><span className="label">{t("ID:")}</span> {person.id}</div>
        {kind === "student" && (
          <>
            <div><span className="label">{t("Major:")}</span> {person.major}</div>
            <div><span className="label">{t("Class:")}</span> {person.cls}</div>
          </>
        )}
        <div className="att-row">
          <span className="label">{t("Attendance:")}</span>
          <span className="att-pill" style={{ background: color }}>{person.att}%</span>
        </div>
        <div>
          <span className="label">{t("Absent:")}</span> {person.absentPct}%
          {person.dates?.length > 0 && <span> {t("On Date:")}</span>}
        </div>
        {person.dates?.length > 0 && (
          <ul className="dates">
            {person.dates.map((d) => <li key={d}>{d}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

function AttCard({ student, cls }) {
  const { t } = useLanguage();
  const att = Number(student.att ?? 0);
  const absent = Math.max(0, 100 - att);
  const color = attColor(att);
  const initials = (student.name || "?").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "?";
  return (
    <div className="att-card">
      <div className="att-card-top">
        <div className="att-avatar" style={{ background: color + "22", color }}>{initials}</div>
        <div className="att-name">{student.name || t("—")}</div>
        <span className="att-pres pill" style={{ color }}>{att}%</span>
      </div>
      <table className="att-meta">
        <tbody>
          <tr><td>{t("ID:")}</td><td>{student.id ?? "—"}</td></tr>
          <tr><td>{t("Major:")}</td><td>{student.major || "—"}</td></tr>
          <tr><td>{t("Class:")}</td><td>{cls?.title || cls?.code || "—"}</td></tr>
        </tbody>
      </table>
      <div className="att-bar">
        <div className="att-fill" style={{ width: `${att}%`, background: color }} />
      </div>
      <div className="att-bottom">
        <span><span className="att-dot" style={{ background: color }} />{t("Present")} {att}%</span>
        <span><span className="att-dot" style={{ background: "#CBD0DA" }} />{t("Absent")} {absent}%</span>
      </div>
    </div>
  );
}

const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function getDayIndex(d) {
  if (!d) return 99;
  const dl = d.toLowerCase();
  const map = { monday: 0, tuesday: 1, wednesday: 2, thursday: 3, friday: 4, saturday: 5, sunday: 6, mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };
  return map[dl] ?? 99;
}

function ClassCard({ cls, schedule, allStudents }) {
  const { t } = useLanguage();
  const [showStudents, setShowStudents] = React.useState(false);
  const [studentQuery, setStudentQuery] = React.useState("");
  const classStudents = allStudents.filter((s) => s.classes?.id === cls.id);
  const filteredStudents = classStudents.filter((s) => (s.name || s.username || s.email || "").toLowerCase().includes(studentQuery.toLowerCase()));
  return (
    <div style={{ background: "#fff", border: "1px solid #E9EBF3", borderRadius: 12, marginBottom: 16, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "linear-gradient(90deg,#F0F3FF,#FBFBFF)", borderBottom: "1px solid #E9EBF3" }}>
        <span style={{ fontFamily: "'Poppins',sans-serif", fontWeight: 600, color: "#182644", fontSize: 13.5, display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "#9AA3B2" }}>{'>'}</span>
          <span style={{ fontSize: 11, fontWeight: 700, background: "#3E5EDB", color: "#fff", borderRadius: 999, padding: "3px 10px" }}>{cls.title || t("Class")} {cls.schedule ? `— ${cls.schedule}` : ""}</span>
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {cls.code && (
            <span style={{ fontFamily: "'SFMono-Regular', Consolas, monospace", fontSize: 11, fontWeight: 700, background: "rgba(62,94,219,.1)", color: "#3E5EDB", borderRadius: 6, padding: "2px 8px" }}>
              {cls.code}
            </span>
          )}
          <button onClick={() => setShowStudents(!showStudents)} style={{ background: showStudents ? "#3E5EDB" : "#fff", color: showStudents ? "#fff" : "#3E5EDB", border: "1.5px solid #3E5EDB", borderRadius: 8, padding: "5px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
            {showStudents ? t("Hide") : t("View")}
          </button>
        </span>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 600, tableLayout: "fixed" }}>
        <thead>
          <tr style={{ textAlign: "left" }}>
            <th style={{ width: "28%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Subject")}</th>
            <th style={{ width: "14%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Day")}</th>
            <th style={{ width: "18%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Time")}</th>
            <th style={{ width: "13%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Room")}</th>
            <th style={{ width: "27%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Teacher")}</th>
          </tr>
        </thead>
        <tbody>
          {schedule ? (
            <tr style={{ borderBottom: "1px solid #F0EEE9" }}>
              <td style={{ padding: "8px 12px", fontWeight: 600, color: "#182644", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{schedule?.subject || "—"}</td>
              <td style={{ padding: "8px 12px" }}>{schedule?.startDay ? (schedule.startDay === schedule.endDay ? schedule.startDay : `${schedule.startDay} - ${schedule.endDay}`) : (schedule?.day || "—")}</td>
              <td style={{ padding: "8px 12px" }}>{schedule?.time || "—"}</td>
              <td style={{ padding: "8px 12px" }}>{schedule?.room || "—"}</td>
              <td style={{ padding: "8px 12px" }}>{schedule?.instructor || schedule?.teacher || "—"}</td>
            </tr>
          ) : (
            <tr style={{ borderBottom: "1px solid #F0EEE9" }}>
              <td colSpan={5} style={{ padding: "16px 12px", color: "#9AA3B2", fontStyle: "italic", textAlign: "center" }}>{t("No class is created for this join code. Add subjects in the Schedule to create it.")}</td>
            </tr>
          )}
        </tbody>
      </table>
      {showStudents && (
        <div style={{ borderTop: "2px solid #E5E7EB", padding: "12px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontWeight: 600, fontSize: 13, color: "#182644" }}>{t("Students")} ({filteredStudents.length})</span>
            <div className="search-box" style={{ width: 200 }}>
              <Search size={14} />
              <input value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} placeholder={t("Search student name...")} />
            </div>
          </div>
          {filteredStudents.length > 0 ? (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ textAlign: "left" }}>
                  <th style={{ padding: "6px 8px", color: "#8A93A6", borderBottom: "1px solid #E5E7EB" }}>{t("ID")}</th>
                  <th style={{ padding: "6px 8px", color: "#8A93A6", borderBottom: "1px solid #E5E7EB" }}>{t("Name")}</th>
                  <th style={{ padding: "6px 8px", color: "#8A93A6", borderBottom: "1px solid #E5E7EB" }}>{t("Email")}</th>
                  <th style={{ padding: "6px 8px", color: "#8A93A6", borderBottom: "1px solid #E5E7EB" }}>{t("Major")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s) => (
                  <tr key={s.id} style={{ borderBottom: "1px solid #F0F3FF" }}>
                    <td style={{ padding: "6px 8px" }}>{s.id}</td>
                    <td style={{ padding: "6px 8px", fontWeight: 600 }}>{s.name || s.username || "—"}</td>
                    <td style={{ padding: "6px 8px" }}>{s.email || "—"}</td>
                    <td style={{ padding: "6px 8px" }}>{s.major || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ color: "#8A93A6", fontSize: 12 }}>{studentQuery ? `${t("No students match your search.")} \"${studentQuery}\"` : t("No students in this class yet.")}</div>
          )}
        </div>
      )}
    </div>
  );
}

function GroupedClassCard({ title, items, allStudents }) {
  const { t } = useLanguage();
  const [showStudents, setShowStudents] = React.useState(false);
  const [studentQuery, setStudentQuery] = React.useState("");
  const classId = items[0]?.cls.id;
  const classStudents = allStudents.filter((s) => s.classes?.id === classId);
  const filteredStudents = classStudents.filter((s) => (s.name || s.username || s.email || "").toLowerCase().includes(studentQuery.toLowerCase()));
  const sorted = [...items].sort((a, b) => getDayIndex(a.schedule?.startDay || a.schedule?.day) - getDayIndex(b.schedule?.startDay || b.schedule?.day));
  const hasSchedule = items.some((item) => item.schedule);
  return (
    <div style={{ background: "#fff", border: "1px solid #E9EBF3", borderRadius: 12, marginBottom: 16, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "linear-gradient(90deg,#F0F3FF,#FBFBFF)", borderBottom: "1px solid #E9EBF3" }}>
        <span style={{ fontFamily: "'Poppins',sans-serif", fontWeight: 600, color: "#182644", fontSize: 13.5, display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "#9AA3B2" }}>{'>'}</span>
          <span style={{ fontSize: 11, fontWeight: 700, background: "#3E5EDB", color: "#fff", borderRadius: 999, padding: "3px 10px" }}>{title || t("Class")}</span>
          <span style={{ fontSize: 11, fontWeight: 700, background: "#182644", color: "#fff", borderRadius: 999, padding: "3px 10px" }}>{items.length} {t("subject(s)")}</span>
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {items[0]?.cls.code && (
            <span style={{ fontFamily: "'SFMono-Regular', Consolas, monospace", fontSize: 11, fontWeight: 700, background: "rgba(62,94,219,.1)", color: "#3E5EDB", borderRadius: 6, padding: "2px 8px" }}>
              {items[0].cls.code}
            </span>
          )}
          <button onClick={() => setShowStudents(!showStudents)} style={{ background: showStudents ? "#3E5EDB" : "#fff", color: showStudents ? "#fff" : "#3E5EDB", border: "1.5px solid #3E5EDB", borderRadius: 8, padding: "5px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
            {showStudents ? t("Hide") : t("View")}
          </button>
        </span>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 600, tableLayout: "fixed" }}>
        <thead>
          <tr style={{ textAlign: "left" }}>
            <th style={{ width: "28%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Subject")}</th>
            <th style={{ width: "14%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Day")}</th>
            <th style={{ width: "18%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Time")}</th>
            <th style={{ width: "13%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Room")}</th>
            <th style={{ width: "27%", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB", padding: "10px 12px", whiteSpace: "nowrap", fontSize: 12 }}>{t("Teacher")}</th>
          </tr>
        </thead>
        <tbody>
          {hasSchedule ? (
            sorted.map((item, i) => (
              <tr key={item.cls.id || i} style={{ borderBottom: "1px solid #F0EEE9" }}>
                <td style={{ padding: "8px 12px", fontWeight: 600, color: "#182644", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.schedule?.subject || "—"}</td>
                <td style={{ padding: "8px 12px" }}>{item.schedule?.startDay ? (item.schedule.startDay === item.schedule.endDay ? item.schedule.startDay : `${item.schedule.startDay} - ${item.schedule.endDay}`) : (item.schedule?.day || "—")}</td>
                <td style={{ padding: "8px 12px" }}>{item.schedule?.time || "—"}</td>
                <td style={{ padding: "8px 12px" }}>{item.schedule?.room || "—"}</td>
                <td style={{ padding: "8px 12px" }}>{item.schedule?.instructor || item.schedule?.teacher || "—"}</td>
              </tr>
            ))
          ) : (
            <tr style={{ borderBottom: "1px solid #F0EEE9" }}>
              <td colSpan={5} style={{ padding: "16px 12px", color: "#9AA3B2", fontStyle: "italic", textAlign: "center" }}>{t("No class is created for this join code. Add subjects in the Schedule to create it.")}</td>
            </tr>
          )}
        </tbody>
      </table>
      {showStudents && (
        <div style={{ borderTop: "2px solid #E5E7EB", padding: "12px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontWeight: 600, fontSize: 13, color: "#182644" }}>{t("Students")} ({filteredStudents.length})</span>
            <div className="search-box" style={{ width: 200 }}>
              <Search size={14} />
              <input value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} placeholder={t("Search student name...")} />
            </div>
          </div>
          {filteredStudents.length > 0 ? (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ textAlign: "left" }}>
                  <th style={{ padding: "6px 8px", color: "#8A93A6", borderBottom: "1px solid #E5E7EB" }}>{t("ID")}</th>
                  <th style={{ padding: "6px 8px", color: "#8A93A6", borderBottom: "1px solid #E5E7EB" }}>{t("Name")}</th>
                  <th style={{ padding: "6px 8px", color: "#8A93A6", borderBottom: "1px solid #E5E7EB" }}>{t("Email")}</th>
                  <th style={{ padding: "6px 8px", color: "#8A93A6", borderBottom: "1px solid #E5E7EB" }}>{t("Major")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s) => (
                  <tr key={s.id} style={{ borderBottom: "1px solid #F0F3FF" }}>
                    <td style={{ padding: "6px 8px" }}>{s.id}</td>
                    <td style={{ padding: "6px 8px", fontWeight: 600 }}>{s.name || s.username || "—"}</td>
                    <td style={{ padding: "6px 8px" }}>{s.email || "—"}</td>
                    <td style={{ padding: "6px 8px" }}>{s.major || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ color: "#8A93A6", fontSize: 12 }}>{studentQuery ? `${t("No students match your search.")} \"${studentQuery}\"` : t("No students in this class yet.")}</div>
          )}
        </div>
      )}
    </div>
  );
}

function AccountTable({ title, accounts, query }) {
  const { t } = useLanguage();
  const rows = Array.isArray(accounts) ? accounts : [];
  const q = (query || "").toString().toLowerCase().trim();
  const filtered = q
    ? rows.filter((a) => {
        const name = (a.username || "").toString().toLowerCase();
        const id = (a.id === null || a.id === undefined ? "" : a.id.toString().toLowerCase());
        return name.includes(q) || id.includes(q);
      })
    : rows;
  return (
    <div className="panel">
      <div className="panel-title">{title} ({filtered.length})</div>
      {q && filtered.length === 0 ? (
        <div style={{ color: "#8A93A6", fontSize: 13, padding: "4px 0" }}>
          {t("No accounts match your search.")} "{query}"
        </div>
      ) : filtered.length > 0 ? (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ textAlign: "left", color: "#3E5EDB", borderBottom: "2px solid #E5E7EB" }}>
              <th style={{ padding: "10px 12px" }}>{t("ID")}</th>
              <th style={{ padding: "10px 12px" }}>{t("Username")}</th>
              <th style={{ padding: "10px 12px" }}>{t("Email")}</th>
              <th style={{ padding: "10px 12px" }}>{t("Phone")}</th>
              <th style={{ padding: "10px 12px" }}>{t("Role")}</th>
              <th style={{ padding: "10px 12px" }}>{t("Status")}</th>
              <th style={{ padding: "10px 12px" }}>{t("Date")}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a, i) => (
              <tr key={i} style={{ borderBottom: "1px solid #F0EEE9" }}>
                <td style={{ padding: "10px 12px", fontWeight: 700, color: "#3E5EDB" }}>{a.id ?? "-"}</td>
                <td style={{ padding: "10px 12px", fontWeight: 600, color: "#182644" }}>{a.username || "-"}</td>
                <td style={{ padding: "10px 12px" }}>{a.email || "-"}</td>
                <td style={{ padding: "10px 12px" }}>{a.phone || "-"}</td>
                <td style={{ padding: "10px 12px" }}>{a.role || "-"}</td>
                <td style={{ padding: "10px 12px" }}>
                  <span style={{ color: a.active === false ? "#D2483C" : "#2E9E6C", fontWeight: 700 }}>
                    {a.active === false ? t("Inactive") : t("Active")}
                  </span>
                </td>
                <td style={{ padding: "10px 12px" }}>{a.date || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="date-label">{t("No accounts found.")}</div>
      )}
    </div>
  );
}

function Placeholder({ title }) {
  const { t } = useLanguage();
  return (
    <div className="placeholder">
      <div className="placeholder-icon"><ChevronRight size={22} /></div>
      <div>
        <div className="placeholder-title">{title}</div>
        <div className="placeholder-sub">{t("This section isn't wired up in the preview yet — it would live here, styled to match the rest of the dashboard.")}</div>
      </div>
    </div>
  );
}

function LoadingSpinner() {
  const { t } = useLanguage();
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: "100px 0" }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, background: "#182644", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 size={22} className="animate-spin" style={{ color: "#fff" }} />
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#6B7280", letterSpacing: 0.2 }}>{t("Loading dashboard...")}</div>
    </div>
  );
}

export default function AdminDashboard() {
  const { t } = useLanguage();
  const [active, setActive] = useActiveTab("overview");
  const [collapsed, setCollapsed] = useState(false);
  const [studentQuery, setStudentQuery] = useState("");
  const [teacherQuery, setTeacherQuery] = useState("");
  const [studentAccQuery, setStudentAccQuery] = useState("");
  const [teacherAccQuery, setTeacherAccQuery] = useState("");
  const [adminAccQuery, setAdminAccQuery] = useState("");
  const [attClass, setAttClass] = useState("all");
  const [attRosterBase, setAttRosterBase] = useState([]);
  const [attRosterByClass, setAttRosterByClass] = useState({});
  const [attOpenClass, setAttOpenClass] = useState(null);
  const [attCodeVisible, setAttCodeVisible] = useState({});
  const [attLoading, setAttLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [incomePie, setIncomePie] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [adminClasses, setAdminClasses] = useState([]);
  const [adminSchedule, setAdminSchedule] = useState([]);
  const [studentAccounts, setStudentAccounts] = useState([]);
  const [teacherAccounts, setTeacherAccounts] = useState([]);
  const [adminAccounts, setAdminAccounts] = useState([]);
  const [badges, setBadges] = useState({ enrollments: 0, contact: 0, report: 0, notifications: 0 });
  const [seen, setSeen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("adminSeenBadges") || "{}");
    } catch {
      return {};
    }
  });

  const effectiveBadge = (key) => {
    const count = badges[key] || 0;
    return count > (seen[key] || 0) ? count : 0;
  };

  const markSeen = (key) => {
    const s = { ...seen, [key]: badges[key] || 0 };
    setSeen(s);
    localStorage.setItem("adminSeenBadges", JSON.stringify(s));
  };

  const user = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  }, []);

  const today = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  }, []);

  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      setError("");
      try {
        const [statsRes, studentsRes, teachersRes, incomeRes, earningsRes, classesRes, scheduleRes] =
          await Promise.all([
            getDashboardStats().catch(() => ({ stats: [] })),
            getStudentAttendance().catch(() => []) ,
            getTeacherAttendance().catch(() => []) ,
            getIncomeData().catch(() => ({ TotalIncome: 0 })),
            getEarnings().catch(() => []),
            getAdminClasses().catch(() => []),
            getAdminSchedule().catch(() => []),
          ]);

        setStats(Array.isArray(statsRes.stats) ? statsRes.stats : []);
        setStudents(Array.isArray(studentsRes) ? studentsRes : []);
        setTeachers(Array.isArray(teachersRes) ? teachersRes : []);
        const total = typeof incomeRes.TotalIncome === 'number' ? incomeRes.TotalIncome : 0;
        setIncomePie([{ name: 'Total Income', value: Math.round(total), color: '#3E5EDB' }]);

        const monthly = Array.isArray(earningsRes) ? earningsRes : [];
        setEarnings(monthly);

        setAdminClasses(Array.isArray(classesRes) ? classesRes : []);
        setAdminSchedule(Array.isArray(scheduleRes) ? scheduleRes : []);

        const [stuAcc, teaAcc, admAcc] = await Promise.all([
          getStudentAccounts().catch(() => []),
          getTeacherAccounts().catch(() => []),
          getAdminAccounts().catch(() => []),
        ]);
        setStudentAccounts(Array.isArray(stuAcc) ? stuAcc : []);
        setTeacherAccounts(Array.isArray(teaAcc) ? teaAcc : []);
        setAdminAccounts(Array.isArray(admAcc) ? admAcc : []);

        const [enrollRes, contactRes, reportsRes, notifRes] = await Promise.all([
          getEnrollments().catch(() => []),
          getContact().catch(() => []),
          getReports().catch(() => []),
          getAdminNotifications().catch(() => ({ notifications: [] })),
        ]);
        const enrollArr = Array.isArray(enrollRes) ? enrollRes : Array.isArray(enrollRes.enrollments) ? enrollRes.enrollments : [];
        const contactArr = Array.isArray(contactRes) ? contactRes : Array.isArray(contactRes.messages) ? contactRes.messages : [];
        const reportsArr = Array.isArray(reportsRes) ? reportsRes : Array.isArray(reportsRes.reports) ? reportsRes.reports : [];
        const notifArr = Array.isArray(notifRes) ? notifRes : Array.isArray(notifRes.notifications) ? notifRes.notifications : [];
        setBadges({
          enrollments: enrollArr.filter((e) => e.status === "PENDING").length,
          contact: contactArr.filter((m) => !m.read).length,
          report: reportsArr.filter((r) => !r.read).length,
          notifications: notifArr.filter((n) => !n.read).length,
        });
      } catch (err) {
        setError(t("Failed to load dashboard data. Make sure the backend server is running."));
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const refreshReports = async () => {
      try {
        const data = await getReports();
        if (cancelled) return;
        const arr = Array.isArray(data) ? data : Array.isArray(data.reports) ? data.reports : [];
        setBadges((b) => ({ ...b, report: arr.filter((r) => !r.read).length }));
      } catch { /* keep last count */ }
    };
    refreshReports();
    const id = setInterval(refreshReports, 10000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  useEffect(() => {
    if (active === "notifications" && badges.notifications > 0) markSeen("notifications");
  }, [active, badges.notifications]);

  useEffect(() => {
    if (active !== "student-att") return;
    let cancelled = false;
    setAttLoading(true);
    const load = async () => {
      try {
        if (attClass === "all") {
          const pairs = await Promise.all(
            (adminClasses.length ? adminClasses : [{ code: "", title: "" }])
              .map(async (c) => {
                const data = c.code ? await getAdminClassStudents(c.code).catch(() => []) : [];
                return { code: c.code, cls: c, students: Array.isArray(data) ? data : [] };
              })
          );
          if (cancelled) return;
          setAttRosterByClass(pairs.reduce((m, p) => { m[p.code] = p.students; return m; }, {}));
        } else if (attClass) {
          const data = await getAdminClassStudents(attClass);
          if (cancelled) return;
          setAttRosterBase(Array.isArray(data) ? data : []);
        }
      } finally {
        if (!cancelled) { setAttLoading(false); }
      }
    };
    load();
    return () => { cancelled = true; };
  }, [active, attClass, adminClasses]);

  const filteredTeachers = teachers.filter((teacher) =>
    (String(teacher.name ?? "") + String(teacher.id ?? "")).toLowerCase().includes(teacherQuery.toLowerCase())
  );
  const filterAttRoster = attRosterBase.filter((s) =>
    (String(s.name ?? "") + String(s.id ?? "")).toLowerCase().includes(studentQuery.toLowerCase())
  );

  const lastMonthA = earnings.length ? earnings[earnings.length - 1]?.a ?? 0 : 0;
  const lastMonthB = earnings.length ? earnings[earnings.length - 1]?.b ?? 0 : 0;
  const avgEarning = earnings.length
    ? Math.round(earnings.reduce((sum, e) => sum + (e.a || 0) + (e.b || 0), 0) / earnings.length)
    : 0;

  const exportEarningsCSV = () => {
    const header = `${t("Month")},a,b`;
    const rows = earnings.map((e) => `"${e.m}","${e.a ?? 0}","${e.b ?? 0}"`).join("\n");
    const blob = new Blob([`${header}\n${rows}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "earnings.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeLabel =
    NAV.flatMap((s) => s.items).find((i) => i.key === active)?.label || "Overview";

  if (sessionStorage.getItem("role") !== "ADMIN") {
    window.location.href = "/";
    return null;
  }

  return (
    <div className="app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        .app *:focus { outline: none; }
        .app {
          font-family: 'Inter', system-ui, sans-serif;
          color: #1F2430;
          background: #F6F4EF;
          min-height: 100vh;
          display: flex;
        }
        .sidebar {
          width: 250px;
          flex-shrink: 0;
          background: #182644;
          color: #E7EAF4;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          transition: width 0.25s ease;
        }
        .sidebar.collapsed { width: 72px; }
        .sidebar.collapsed .sidebar-head { padding: 48px 0 16px; display: flex; flex-direction: column; align-items: center; }
        .sidebar.collapsed .avatar-ring { margin-bottom: 0; }
        .sidebar.collapsed .sidebar-head-title { display: none; }
        .sidebar.collapsed .sidebar-scroll { padding: 18px 8px 30px; }
        .sidebar.collapsed .nav-section-label { display: none; }
        .sidebar.collapsed .nav-item { justify-content: center; padding: 9px 0; }
        .sidebar.collapsed .nav-label { display: none; }
        .sidebar-collapse-btn {
          position: absolute; top: 12px; right: 10px;
          width: 28px; height: 28px; border-radius: 8px;
          background: rgba(255,255,255,0.1); border: none; color: #C9D0E8;
          display: flex; align-items: center; justify-content: center; cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .sidebar-collapse-btn:hover { background: rgba(255,255,255,0.2); color: #fff; }
        .sidebar.collapsed .sidebar-collapse-btn { right: auto; left: 50%; top: 12px; transform: translateX(-50%); }
        .sidebar-head {
          padding: 26px 22px 20px;
          background: linear-gradient(160deg,#233766,#182644 70%);
          border-bottom: 1px solid rgba(255,255,255,0.08);
          position: relative;
        }
        .avatar-ring {
          width: 56px; height: 56px; border-radius: 50%;
          background: #3E5EDB;
          display: flex; align-items: center; justify-content: center;
          margin-bottom: 12px;
          box-shadow: 0 0 0 3px rgba(255,255,255,0.15);
        }
        .sidebar-head-title {
          font-family: 'Poppins', sans-serif;
          font-weight: 600;
          font-size: 14.5px;
          letter-spacing: 0.2px;
        }
        .sidebar-scroll { padding: 18px 14px 30px; overflow-y: auto; }
        .nav-section { margin-bottom: 18px; }
        .nav-section-label {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.09em;
          color: #7C89B8;
          padding: 0 10px 8px;
          font-weight: 600;
        }
        .nav-item {
          display: flex; align-items: center; gap: 10px;
          padding: 9px 12px;
          border-radius: 8px;
          font-size: 13.5px;
          color: #C9D0E8;
          cursor: pointer;
          margin-bottom: 3px;
          transition: background 0.15s ease, color 0.15s ease;
          background: transparent;
          border: none;
          width: 100%;
          text-align: left;
          position: relative;
        }
        .nav-badge {
          position: absolute;
          top: 7px;
          right: 8px;
          min-width: 17px;
          height: 17px;
          padding: 0 5px;
          border-radius: 999px;
          background: #ef4444;
          color: #fff;
          font-size: 10.5px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
          box-shadow: 0 2px 6px rgba(239, 68, 68, 0.45);
        }
        .nav-item:hover { background: rgba(255,255,255,0.06); color: #fff; }
        .nav-item.active {
          background: #3E5EDB;
          color: #fff;
          box-shadow: 0 4px 14px rgba(62,94,219,0.4);
        }
        .main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
        .topbar {
          background: #FBF4EE;
          padding: 22px 34px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #ECE3D8;
        }
        .topbar-title {
          font-family: 'Poppins', sans-serif;
          font-size: 21px;
          font-weight: 600;
          color: #182644;
        }
        .topbar-sub { font-size: 12.5px; color: #9A8F80; margin-top: 2px; }
        .logout-btn {
          background: #3E5EDB;
          color: #fff;
          border: none;
          padding: 10px 20px;
          border-radius: 9px;
          font-size: 13.5px;
          font-weight: 600;
          display: flex; align-items: center; gap: 8px;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(62,94,219,0.35);
        }
        .content { padding: 26px 34px 60px; flex: 1; }
        .content-row {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 22px; gap: 20px; flex-wrap: wrap;
        }
        .date-label { color: #6B7280; font-size: 13.5px; }
        .search-box {
          display: flex; align-items: center; gap: 8px;
          background: #EFEBE3; border-radius: 10px;
          padding: 9px 14px; width: 260px; color: #8A8378;
        }
        .search-box input {
          border: none; outline: none; background: transparent;
          font-size: 13px; width: 100%; color: #1F2430;
        }
        .error-banner {
          background: #FBE3E0; border: 1px solid #E0665A;
          color: #D2483C; border-radius: 10px; padding: 12px 18px;
          font-size: 13px; margin-bottom: 20px;
        }
        .stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0,1fr));
          gap: 20px;
          margin-bottom: 22px;
        }
        .stat-tile {
          background: #fff;
          border-radius: 14px;
          padding: 18px 20px;
          box-shadow: 0 4px 16px rgba(24,38,68,0.06);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .stat-tile-title {
          font-size: 13px; font-weight: 600; color: #1F2430;
        }
        .stat-tile-value {
          font-size: 30px; font-weight: 700; line-height: 1;
        }
        .overview-head {
          display: flex; justify-content: space-between; align-items: flex-end;
          margin-bottom: 22px;
        }
        .overview-greet {
          font-size: 22px; font-weight: 700; color: #1F2430; margin-bottom: 4px;
        }
        .overview-grid {
          display: grid;
          grid-template-columns: 1.6fr 1fr;
          gap: 20px;
          margin-bottom: 22px;
        }
        .panel {
          background: #fff; border-radius: 14px; padding: 18px 20px;
          box-shadow: 0 4px 16px rgba(24,38,68,0.06);
        }
        .panel-title { font-size: 14px; font-weight: 700; color: #1F2430; margin-bottom: 14px; }
        .attention-list { display: flex; flex-direction: column; gap: 10px; }
        .attention-item {
          display: flex; align-items: center; gap: 12px;
          width: 100%; text-align: left; cursor: pointer;
          background: #FAF9F6; border: 1px solid #EFECE6; border-radius: 12px;
          padding: 12px 14px;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .attention-item:hover { background: #F3F1EB; border-color: #E2DED5; }
        .attention-ico {
          width: 38px; height: 38px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .attention-text { display: flex; flex-direction: column; flex: 1; min-width: 0; }
        .attention-title { font-size: 13.5px; font-weight: 600; color: #1F2430; }
        .attention-sub { font-size: 12px; color: #7A8290; margin-top: 2px; }
        .attention-count {
          font-size: 13px; font-weight: 700; color: #3E5EDB;
          background: #E9EEFF; border-radius: 999px; padding: 4px 10px;
        }
        .account-summary { display: flex; flex-direction: column; gap: 10px; }
        .account-row {
          display: flex; align-items: center; gap: 12px;
          background: #FAF9F6; border-radius: 12px; padding: 12px 14px;
        }
        .account-ico {
          width: 34px; height: 34px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .account-name { flex: 1; font-size: 13.5px; font-weight: 600; color: #1F2430; }
        .account-num { font-size: 18px; font-weight: 700; color: #1F2430; }
        .person-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
          gap: 20px;
        }
        .att-class-picker { display: flex; align-items: center; gap: 8px; }
        .att-class-picker label { font-size: 13px; font-weight: 600; color: #182644; }
        .att-class-select {
          border: 1px solid #E2E8F0; border-radius: 10px; padding: 8px 32px 8px 14px;
          font-size: 13px; color: #1F2430; background: #fff; cursor: pointer; outline: none;
          max-width: 260px; font-family: inherit;
        }
        .att-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 18px;
        }
        .att-class-sections { display: flex; flex-direction: column; gap: 14px; }
        .att-class-section { background: #FBFBFD; border: 1px solid #ECEEF4; border-radius: 16px; overflow: hidden; }
        .att-class-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 18px; width: 100%; background: none; border: none; cursor: pointer; font-family: inherit; text-align: left; }
        .att-class-head:hover { background: #F4F5FA; }
        .att-class-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; min-width: 0; }
        .att-class-title { font-family: 'Poppins',sans-serif; font-weight: 700; color: #182644; font-size: 15px; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .att-code-wrap { display: inline-flex; align-items: center; gap: 6px; }
        .att-code { font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: normal; }
        .att-code.masked { color: #9AA3B2; letter-spacing: normal; }
        .att-code-eye { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 8px; border: 1px solid #E3E7F0; background: #fff; color: #3E5EDB; cursor: pointer; padding: 0; transition: background .15s ease; }
        .att-code-eye:hover { background: #E9EEFF; }
        .att-class-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .att-chip { font-size: 12px; font-weight: 600; color: #3E5EDB; background: #E9EEFF; border-radius: 999px; padding: 4px 12px; white-space: nowrap; }
        .att-class-side { display: flex; align-items: center; gap: 12px; }
        .att-class-count { font-size: 13px; font-weight: 700; color: #6B7280; }
        .att-chevron { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 8px; background: #3E5EDB; color: #fff; font-size: 16px; line-height: 1; transition: transform .15s ease; }
        .att-chevron.open { transform: rotate(180deg); }
        .att-class-students { border-top: 1px solid #ECEEF4; padding: 18px; }

        .att-class-students .att-grid { margin-top: 0; }
        .att-card {
          background: #fff; border: 1px solid #ECEEF4; border-radius: 16px;
          padding: 18px; box-shadow: 0 4px 16px rgba(24,38,68,0.06);
          transition: transform .15s ease, box-shadow .15s ease;
        }
        .att-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(24,38,68,0.10); }
        .att-card-top { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
        .att-avatar {
          width: 42px; height: 42px; border-radius: 12px; font-weight: 800; font-size: 15px;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .att-name { flex: 1; font-weight: 700; color: #182644; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .att-pres { font-weight: 800; font-size: 13px; padding: 4px 12px; border-radius: 999px; }
        .att-pres { background: rgba(46,158,108,0.12); }
        .att-meta { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
        .att-meta td { padding: 5px 0; font-size: 12.5px; }
        .att-meta td:first-child { color: #8A93A6; width: 90px; }
        .att-meta td:last-child { color: #1F2430; font-weight: 600; }
        .att-bar { height: 8px; border-radius: 999px; background: #EEF0F5; overflow: hidden; margin-bottom: 12px; }
        .att-fill { height: 100%; border-radius: 999px; transition: width .3s ease; }
        .att-bottom { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; color: #6B7280; font-weight: 600; }
        .att-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; vertical-align: middle; }
        .person-card {
          background: #fff; border-radius: 14px; overflow: hidden;
          box-shadow: 0 4px 16px rgba(24,38,68,0.07);
        }
        .person-card-head {
          background: #DCEEE1; padding: 22px 0; display: flex; justify-content: center;
        }
        .person-avatar {
          width: 52px; height: 52px; border-radius: 50%;
          background: #ffffffaa; display: flex; align-items: center; justify-content: center;
          color: #182644;
        }
        .person-card-body { padding: 16px 18px 20px; font-size: 12.8px; line-height: 1.9; }
        .label { color: #182644; font-weight: 600; }
        .att-row { display: flex; align-items: center; gap: 8px; }
        .att-pill {
          color: #fff; font-size: 11.5px; font-weight: 700;
          padding: 2px 9px; border-radius: 999px;
        }
        .dates { margin: 4px 0 0 0; padding-left: 18px; color: #6B7280; }
        .income-top {
          display: grid; grid-template-columns: 1fr 1.4fr; gap: 20px; margin-bottom: 26px;
        }
        .income-summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 22px; }
        .income-sum-card {
          background: #fff; border-radius: 14px; padding: 16px 20px;
          box-shadow: 0 4px 16px rgba(24,38,68,0.06);
        }
        .income-sum-label { font-size: 12px; color: #9A8F80; }
        .income-sum-value { font-size: 22px; font-weight: 800; color: #182644; margin-top: 4px; }
        .panel { background: #fff; border-radius: 14px; padding: 22px; box-shadow: 0 4px 16px rgba(24,38,68,0.06); }
        .panel-title { font-family:'Poppins',sans-serif; font-weight: 600; color: #182644; margin-bottom: 16px; font-size: 15px; }
        .pie-wrap { display: flex; align-items: center; gap: 20px; }
        .pie-legend { display: flex; flex-direction: column; gap: 10px; }
        .legend-chip {
          display: flex; align-items: center; gap: 8px;
          font-size: 12.5px; font-weight: 600; padding: 8px 12px; border-radius: 9px;
          background: #F6F4EF;
        }
        .dot { width: 9px; height: 9px; border-radius: 50%; }
        .group-section { background: #fff; border-radius: 14px; padding: 20px 22px 24px; margin-bottom: 20px; box-shadow: 0 4px 16px rgba(24,38,68,0.06); }
        .class-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(480px, 1fr)); gap: 16px; }
        .class-card { padding: 18px 20px; margin: 0; }
        .class-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
        .class-card-title { font-family:'Poppins',sans-serif; font-weight: 600; font-size: 16px; color: #182644; }
        .class-code-chip {
          font-family: 'SFMono-Regular', Consolas, monospace; font-size: 12px; font-weight: 700; letter-spacing: .5px;
          padding: 4px 10px; border-radius: 999px; background: rgba(62,94,219,.1); color: #3E5EDB;
        }
        .class-card-meta { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 6px 14px; font-size: 13px; line-height: 1.7; }
        .class-card-meta .label { color: #8A93A6; font-weight: 500; }
        @media (max-width: 600px) {
          .class-grid { grid-template-columns: 1fr; }
          .class-card-meta { grid-template-columns: 1fr 1fr; }
        }
        .group-title { font-family:'Poppins',sans-serif; color: #3E5EDB; font-weight: 600; margin-bottom: 14px; font-size: 14.5px; }
        .group-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
        .group-row {
          display: flex; align-items: center; gap: 12px;
          background: #FAF8F4; border-radius: 10px; padding: 10px 14px;
        }
        .group-avatar {
          width: 34px; height: 34px; border-radius: 50%; background: #EFEBE3;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: #6B7280;
        }
        .group-info { font-size: 11.5px; line-height: 1.65; flex: 1; }
        .group-actions { display: flex; flex-direction: column; gap: 6px; }
        .btn-update, .btn-delete {
          border: none; border-radius: 7px; font-size: 10.5px; font-weight: 700;
          padding: 5px 10px; cursor: pointer; color: #fff;
        }
        .btn-update { background: #2E9E6C; }
        .btn-delete { background: #D2483C; }
        .placeholder {
          background: #fff; border-radius: 14px; padding: 40px 30px;
          display: flex; gap: 18px; align-items: flex-start;
          box-shadow: 0 4px 16px rgba(24,38,68,0.06);
          color: #6B7280;
        }
        .placeholder-icon { color: #3E5EDB; margin-top: 3px; }
        .placeholder-title { font-family:'Poppins',sans-serif; color:#182644; font-weight:600; font-size:15px; margin-bottom:6px; }
        .placeholder-sub { font-size: 13px; max-width: 480px; line-height: 1.6; }
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (max-width: 980px) {
          .stat-grid { grid-template-columns: 1fr; }
          .income-top { grid-template-columns: 1fr; }
          .income-summary { grid-template-columns: 1fr 1fr; }
          .group-grid { grid-template-columns: 1fr; }
          .sidebar { width: 210px; }
        }
        @media (max-width: 720px) {
          .sidebar { display: none; }
          .main { padding-bottom: 68px; }
          .content { padding: 20px 16px 60px; }
          .topbar { padding: 16px 20px; flex-wrap: wrap; gap: 12px; }
          .topbar-title { font-size: 18px; }
          .mobile-bottom-nav {
            display: flex; position: fixed; bottom: 0; left: 0; right: 0; z-index: 9997;
            background: #fff; border-top: 1px solid #ECE3D8;
            box-shadow: 0 -4px 18px rgba(24,38,68,0.08);
          }
        }
        @media (min-width: 721px) { .mobile-bottom-nav { display: none; } }
        .mobile-bottom-nav { display: none; }
        .mb-item {
          flex: 1; border: none; background: transparent; padding: 10px 4px;
          display: flex; flex-direction: column; align-items: center; gap: 3px;
          font-size: 10px; font-weight: 600; color: #9A8F80; cursor: pointer;
        }
        .mb-item.active { color: #3E5EDB; }
      `}</style>

      <aside className={"sidebar" + (collapsed ? " collapsed" : "")}>
        <div className="sidebar-head">
          <button
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? t("Expand sidebar") : t("Collapse sidebar")}
          >
            {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
          </button>
          <div className="avatar-ring"><UserCircle2 size={30} color="#fff" /></div>
          <div className="sidebar-head-title">{t("Admin:")} {user.username || (user.email || "").split("@")[0] || t("Admin")}</div>
        </div>
        <div className="sidebar-scroll">
          {NAV.map((section) => (
            <div className="nav-section" key={section.label}>
              <div className="nav-section-label">{t(section.label)}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    className={"nav-item" + (active === item.key ? " active" : "")}
                    onClick={() => {
                      setActive(item.key);
                      if (badges[item.key] > (seen[item.key] || 0)) markSeen(item.key);
                    }}
                  >
                    <Icon size={16} strokeWidth={1.8} />
                    <span className="nav-label">{t(item.label)}</span>
                    {effectiveBadge(item.key) > 0 && <span className="nav-badge">{effectiveBadge(item.key)}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <div>
            <div className="topbar-title">{t("Welcome Admin Dashboard")}</div>
            <div className="topbar-sub">{t("CIU System Admin")}</div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              className="logout-btn"
              style={{ background: "#182644" }}
              onClick={() => (window.location.href = "/")}
            >
              <LayoutGrid size={15} /> {t("Visit Public Page")}
            </button>
            <LogoutModal className="logout-btn" style={{ background: "#ef4444" }}><LogOut size={15} /> {t("Logout")}</LogoutModal>
          </div>
        </div>

        <div className="content">
          {error && <div className="error-banner">{error}</div>}

          {loading ? (
            <LoadingSpinner />
          ) : (
          <div key={active} className="fade-in">

          {active === "overview" && (
            <>
              <div className="overview-head">
                <div>
                  <div className="overview-greet">{t("Welcome back")}, {user.username || user.email || t("Admin")}</div>
                  <div className="date-label">{today}</div>
                </div>
              </div>
              <div className="stat-grid">
                <StatTile title={t("Total Staff")} value={stats[0]?.value ?? 0} color="#3E5EDB" />
                <StatTile title={t("Total Users")} value={stats[1]?.value ?? 0} color="#7C5CBF" />
                <StatTile title={t("Total Students")} value={stats[2]?.value ?? 0} color="#E0A520" />
                <StatTile title={t("Total Contact")} value={stats[3]?.value ?? 0} color="#2E8BC0" />
              </div>
              <div className="overview-grid">
                <div className="panel">
                  <div className="panel-title">{t("Needs Attention")}</div>
                  <div className="attention-list">
                    <button className="attention-item" onClick={() => setActive("enrollments")}>
                      <span className="attention-ico" style={{ background: "#FDEFC9", color: "#B47D00" }}><UserPlus size={17} /></span>
                      <span className="attention-text">
                        <span className="attention-title">{t("Pending Enrollments")}</span>
                        <span className="attention-sub">{badges.enrollments} {t("awaiting review")}</span>
                      </span>
                      <span className="attention-count">{badges.enrollments || "—"}</span>
                    </button>
                    <button className="attention-item" onClick={() => setActive("contact")}>
                      <span className="attention-ico" style={{ background: "#DCEEFA", color: "#1B6AA8" }}><Inbox size={17} /></span>
                      <span className="attention-text">
                        <span className="attention-title">{t("Unread Contact")}</span>
                        <span className="attention-sub">{badges.contact} {t("new messages")}</span>
                      </span>
                      <span className="attention-count">{badges.contact || "—"}</span>
                    </button>
                    <button className="attention-item" onClick={() => setActive("report")}>
                      <span className="attention-ico" style={{ background: "#FBE3E0", color: "#B3443A" }}><FileBarChart size={17} /></span>
                      <span className="attention-text">
                        <span className="attention-title">{t("Open Reports")}</span>
                        <span className="attention-sub">{badges.report} {t("pending review")}</span>
                      </span>
                      <span className="attention-count">{badges.report || "—"}</span>
                    </button>
                  </div>
                </div>
                <div className="panel">
                  <div className="panel-title">{t("Accounts")}</div>
                  <div className="account-summary">
                    <div className="account-row">
                      <span className="account-ico" style={{ background: "#E7E3F7", color: "#6C4FCB" }}><UserCircle2 size={16} /></span>
                      <span className="account-name">{t("Admins")}</span>
                      <b className="account-num">{adminAccounts.length}</b>
                    </div>
                    <div className="account-row">
                      <span className="account-ico" style={{ background: "#DCEEE1", color: "#2E9E6C" }}><UserCheck size={16} /></span>
                      <span className="account-name">{t("Teachers")}</span>
                      <b className="account-num">{teacherAccounts.length}</b>
                    </div>
                    <div className="account-row">
                      <span className="account-ico" style={{ background: "#FDEFC9", color: "#B47D00" }}><Users size={16} /></span>
                      <span className="account-name">{t("Students")}</span>
                      <b className="account-num">{studentAccounts.length}</b>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {active === "income" && (
            <>
              <div className="content-row">
                <div className="date-label">{today}</div>
                <button className="logout-btn" style={{ background: "#182644", padding: "9px 16px" }} onClick={exportEarningsCSV} disabled={!earnings.length}>
                  <FileDown size={15} /> {t("Export Earnings CSV")}
                </button>
              </div>
              <div className="income-summary">
                <div className="income-sum-card">
                  <div className="income-sum-label">{t("Total Income")}</div>
                  <div className="income-sum-value">{incomePie[0] ? `$${incomePie[0].value.toLocaleString()}` : "—"}</div>
                </div>
                <div className="income-sum-card">
                  <div className="income-sum-label">{t("Last Month (a)")}</div>
                  <div className="income-sum-value">{lastMonthA ? `$${lastMonthA.toLocaleString()}` : "—"}</div>
                </div>
                <div className="income-sum-card">
                  <div className="income-sum-label">{t("Last Month (b)")}</div>
                  <div className="income-sum-value">{lastMonthB ? `$${lastMonthB.toLocaleString()}` : "—"}</div>
                </div>
                <div className="income-sum-card">
                  <div className="income-sum-label">{t("Monthly Average")}</div>
                  <div className="income-sum-value">{avgEarning ? `$${avgEarning.toLocaleString()}` : "—"}</div>
                </div>
              </div>
              <div className="income-top">
                <div className="panel">
                  <div className="panel-title">{t("Student and System Amount")}</div>
                  <div className="pie-wrap">
                    <ResponsiveContainer width="55%" height={180}>
                      <PieChart>
                        <Pie data={incomePie} dataKey="value" innerRadius={38} outerRadius={70} paddingAngle={2}>
                          {incomePie.map((f) => <Cell key={f.name} fill={f.color} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pie-legend">
                      {incomePie.map((f) => (
                        <div className="legend-chip" key={f.name}>
                          <span className="dot" style={{ background: f.color }} />
                          {f.value}% {t(f.name)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="panel">
                  <div className="panel-title">{t("Earning — Last Months")}</div>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={earnings}>
                      <defs>
                        <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3E5EDB" stopOpacity={0.5} />
                          <stop offset="100%" stopColor="#3E5EDB" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F2C14E" stopOpacity={0.5} />
                          <stop offset="100%" stopColor="#F2C14E" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEE" />
                      <XAxis dataKey="m" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip />
                      <Area type="monotone" dataKey="a" stroke="#3E5EDB" fill="url(#ga)" strokeWidth={2} />
                      <Area type="monotone" dataKey="b" stroke="#F2C14E" fill="url(#gb)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {active === "student-att" && (
            <>
              <div className="content-row">
                <div className="date-label">{today}</div>
                <div className="att-class-picker">
                  <label>{t("Class:")}</label>
                  <select value={attClass} onChange={(e) => setAttClass(e.target.value)} className="att-class-select">
                    <option value="all">{t("All classes")}</option>
                    {adminClasses.map((c) => (
                      <option key={c.id ?? c.code} value={c.code}>{c.code ? `${c.code} — ` : ""}{c.title}</option>
                    ))}
                  </select>
                </div>
                <div className="search-box">
                  <Search size={15} />
                  <input
                    placeholder={t("Search students attendance...")}
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                  />
                </div>
              </div>
              {attLoading ? (
                <div className="date-label">{t("Loading attendance...")}</div>
              ) : attClass === "all" ? (
                adminClasses.length > 0 ? (
                  <div className="att-class-sections">
                    {adminClasses.map((c) => {
                      const roster = (attRosterByClass[c.code] || []).filter((s) =>
                        (String(s.name ?? "") + String(s.id ?? "")).toLowerCase().includes(studentQuery.toLowerCase())
                      );
                      const open = attOpenClass === (c.code || c.id);
                      const codeVisible = !!attCodeVisible[c.code || c.id];
                      const clsTitle = c.title || "";
                      const major = c.major || (clsTitle.match(/^(.*?)\s+\d+\s*$/i) || [])[1] || clsTitle || "—";
                      const year = c.year || (clsTitle.match(/(?:Year\s*)?(\d+)\s*$/i) || [])[1] || "—";
                      const semRaw = c.semester || c.schedule || "";
                      const semMatch = semRaw.match(/(\d+)/);
                      const semester = semMatch ? semMatch[1] : semRaw || "—";
                      return (
                        <div className="att-class-section" key={c.id ?? c.code}>
                          <div
                            className="att-class-head"
                            role="button"
                            tabIndex={0}
                            onClick={() => setAttOpenClass(open ? null : (c.code || c.id))}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setAttOpenClass(open ? null : (c.code || c.id));
                              }
                            }}
                          >
                            <span className="att-class-row">
                              <span className="att-class-title">
                                {c.code ? (
                                  <span className="att-code-wrap">
                                    <span className={"att-code" + (codeVisible ? "" : " masked")}>
                                      {codeVisible ? `CODE: ${c.code}` : "CODE: ******"}
                                    </span>
                                    <button
                                      type="button"
                                      className="att-code-eye"
                                      title={codeVisible ? t("Hide code") : t("Show code")}
                                      aria-label={codeVisible ? t("Hide code") : t("Show code")}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const key = c.code || c.id;
                                        setAttCodeVisible((prev) => ({ ...prev, [key]: !prev[key] }));
                                      }}
                                    >
                                      {codeVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                    {" — "}
                                  </span>
                                ) : null}
                                {major}
                              </span>
                              <span className="att-class-meta">
                                <span className="att-chip">{t("Major:")} {major}</span>
                                <span className="att-chip">{t("Semester:")} {semester}</span>
                                <span className="att-chip">{t("Year:")} {year}</span>
                              </span>
                            </span>
                            <span className="att-class-side">
                              <span className="att-class-count">{roster.length} {t("student(s)")}</span>
                              <span className={"att-chevron" + (open ? " open" : "")}>{open ? "−" : "+"}</span>
                            </span>
                          </div>
                          {open && (
                            <div className="att-class-students">
                              {roster.length > 0 ? (
                                <div className="att-grid">
                                  {roster.map((s) => <AttCard key={s.id} student={s} cls={c} />)}
                                </div>
                              ) : (
                                <div className="date-label">{t("No students in this class yet.")}</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="date-label">{t("No classes created yet.")}</div>
                )
              ) : filterAttRoster.length > 0 ? (
                <div className="att-grid">
                  {filterAttRoster.map((s) => <AttCard key={s.id} student={s} cls={adminClasses.find((c) => c.code === attClass)} />)}
                </div>
              ) : (
                <div className="date-label">{t("No students in this class yet.")}</div>
              )}
            </>
          )}

          {active === "teacher-att" && (
            <>
              <div className="content-row">
                <div className="date-label">{today}</div>
                <div className="search-box">
                  <Search size={15} />
                  <input
                    placeholder={t("Search teachers attendance...")}
                    value={teacherQuery}
                    onChange={(e) => setTeacherQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="person-grid">
                {filteredTeachers.length > 0
                  ? filteredTeachers.map((teacher) => <PersonCard key={teacher.id + teacher.name} person={teacher} kind="teacher" />)
                  : <div className="date-label">{t("No attendance records found.")}</div>
                }
              </div>
            </>
          )}

          {active === "student-acc" && (
            <>
              <div className="content-row">
                <div className="date-label">{today}</div>
                <div className="search-box">
                  <Search size={15} />
                  <input
                    placeholder={t("Search student by ID, name, email...")}
                    value={studentAccQuery}
                    onChange={(e) => setStudentAccQuery(e.target.value)}
                  />
                </div>
              </div>
              <AccountTable title={t("Student Accounts")} accounts={studentAccounts} query={studentAccQuery} />
            </>
          )}

          {active === "teacher-acc" && (
            <>
              <div className="content-row">
                <div className="date-label">{today}</div>
                <div className="search-box">
                  <Search size={15} />
                  <input
                    placeholder={t("Search teacher by ID, name, email...")}
                    value={teacherAccQuery}
                    onChange={(e) => setTeacherAccQuery(e.target.value)}
                  />
                </div>
              </div>
              <AccountTable title={t("Teacher Accounts")} accounts={teacherAccounts} query={teacherAccQuery} />
            </>
          )}

          {active === "admin-acc" && (
            <>
              <div className="content-row">
                <div className="date-label">{today}</div>
                <div className="search-box">
                  <Search size={15} />
                  <input
                    placeholder={t("Search admin by ID, name, email...")}
                    value={adminAccQuery}
                    onChange={(e) => setAdminAccQuery(e.target.value)}
                  />
                </div>
              </div>
              <AccountTable title={t("Admin Accounts")} accounts={adminAccounts} query={adminAccQuery} />
            </>
          )}

          {active === "user-mgmt" && (
            <UserManagement />
          )}

          {active === "courses" && (
            <CourseManagement />
          )}

          {active === "news" && (
            <NewsManagement />
          )}

          {active === "enrollments" && (
            <EnrollmentManagement
              onPendingChange={(n) => setBadges((b) => ({ ...b, enrollments: n }))}
            />
          )}

          {active === "contact" && (
            <ContactInbox
              onUnreadChange={(n) => setBadges((b) => ({ ...b, contact: n }))}
            />
          )}

          {active === "audit-log" && (
            <AuditLog />
          )}

          {active === "progression" && (
            <Progression />
          )}

          {active === "students" && (
            <StudentRecords />
          )}

          {active === "cards" && (
            <StudentCardManager />
          )}

          {active === "schedule" && (
            <ScheduleBuilder />
          )}

          {active === "classes" && (
            <>
              <div className="content-row">
                <div className="date-label">{t("Classes created from the schedule — share the join code so students can join.")}</div>
              </div>
              {adminClasses.length > 0 ? (
                <div>
                  {(() => {
                    const groups = {};
                    for (const c of adminClasses) {
                      const allScheds = adminSchedule.filter((s) => s.joinCode === c.code);
                      if (allScheds.length === 0) continue;
                      const key = (c.title || "") + "|" + (c.schedule || "");
                      if (!groups[key]) groups[key] = { title: (c.title || t("Class")) + (c.schedule ? ` — ${c.schedule}` : ""), items: [] };
                      allScheds.forEach((sched) => groups[key].items.push({ cls: c, schedule: sched }));
                    }
                    return Object.values(groups).map((g) =>
                      g.items.length === 1
                        ? <ClassCard key={g.items[0].cls.id + "-" + (g.items[0].schedule?.id || 0)} cls={g.items[0].cls} schedule={g.items[0].schedule} allStudents={studentAccounts} />
                        : <GroupedClassCard key={g.title} title={g.title} items={g.items} allStudents={studentAccounts} />
                    );
                  })()}
                </div>
              ) : (
                <div className="date-label">{t("No classes yet — save a schedule with a teacher assigned.")}</div>
              )}
            </>
          )}

          {active === "report" && (
            <ReportPage />
          )}

          {active === "notifications" && (
            <NotificationsCenter />
          )}

          {!["overview", "income", "classes", "students", "progression", "cards", "student-att", "teacher-att", "student-acc", "teacher-acc", "admin-acc", "user-mgmt", "courses", "news", "enrollments", "contact", "audit-log", "schedule", "report", "notifications"].includes(active) && (
            <Placeholder title={t(activeLabel)} />
          )}
          </div>
          )}
        </div>

        <nav className="mobile-bottom-nav" aria-label={t("Mobile navigation")}>
          {[
            { key: "overview", label: t("Overview"), icon: LayoutGrid },
            { key: "income", label: t("Income"), icon: TrendingUp },
            { key: "student-att", label: t("Attendance"), icon: ClipboardCheck },
            { key: "enrollments", label: t("Enrollments"), icon: UserPlus },
            { key: "contact", label: t("Inbox"), icon: Inbox },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.key} className={"mb-item" + (active === item.key ? " active" : "")} onClick={() => { setActive(item.key); if (badges[item.key] > (seen[item.key] || 0)) markSeen(item.key); }}>
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}