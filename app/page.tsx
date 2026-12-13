"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Role = "admin" | "teacher" | "student" | "parent";
type Tab = "dashboard" | "timetable" | "communication" | "documents";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
}

interface StudentRecord {
  id: string;
  roll: number;
  name: string;
  grade: string;
  attendance_pct: number;
  fee_due: number;
  present_today: boolean;
  math_marks: number;
  science_marks: number;
}

interface LeaveRequest {
  id: string;
  child_name: string;
  leave_date: string;
  reason: string;
  status: string;
}

interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: string;
  author_name: string;
  created_at: string;
}

interface Message {
  id: string;
  sender_name: string;
  sender_role: string;
  recipient_role: string;
  subject: string;
  body: string;
  created_at: string;
}

interface TimetableSlot {
  id: string;
  grade: string;
  day_of_week: string;
  time_slot: string;
  subject: string;
  teacher_name: string;
  room: string;
}

const SUBJECT_ATTENDANCE = [
  { subject: "Mathematics", attended: 38, total: 42 },
  { subject: "Science", attended: 34, total: 40 },
  { subject: "English", attended: 30, total: 41 },
  { subject: "Computer Science", attended: 28, total: 30 },
];

export default function EduSpherePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");

  // Auth form
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [signupRole, setSignupRole] = useState<Role>("admin");
  const [authMessage, setAuthMessage] = useState("");

  // Core ERP state
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusBanner, setStatusBanner] = useState("");

  // Admin: Add student
  const [newName, setNewName] = useState("");
  const [newGrade, setNewGrade] = useState("8-A");
  const [newFeeDue, setNewFeeDue] = useState("4500");

  // Parent / Document selection
  const [selectedChild, setSelectedChild] = useState("Aarav Sharma");
  const [leaveDate, setLeaveDate] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [docType, setDocType] = useState<"report" | "receipt">("report");

  // Announcements & Messaging forms
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annAudience, setAnnAudience] = useState("All");
  const [msgRecipient, setMsgRecipient] = useState("teacher");
  const [msgSubject, setMsgSubject] = useState("");
  const [msgBody, setMsgBody] = useState("");

  // Timetable management form
  const [ttGrade, setTtGrade] = useState("8-A");
  const [ttDay, setTtDay] = useState("Monday");
  const [ttTime, setTtTime] = useState("12:00 – 12:45");
  const [ttSubject, setTtSubject] = useState("");
  const [ttTeacher, setTtTeacher] = useState("");
  const [ttRoom, setTtRoom] = useState("Room 204");
  const [filterDay, setFilterDay] = useState("All");

  const loadErpData = async () => {
    const [studentsRes, leavesRes, annRes, msgRes, ttRes] = await Promise.all([
      supabase.from("students").select("*").order("roll", { ascending: true }),
      supabase.from("leave_requests").select("*").order("created_at", { ascending: false }),
      supabase.from("announcements").select("*").order("created_at", { ascending: false }),
      supabase.from("messages").select("*").order("created_at", { ascending: false }),
      supabase.from("timetable").select("*").order("time_slot", { ascending: true }),
    ]);
    if (studentsRes.data) setStudents(studentsRes.data as StudentRecord[]);
    if (leavesRes.data) setLeaveRequests(leavesRes.data as LeaveRequest[]);
    if (annRes.data) setAnnouncements(annRes.data as Announcement[]);
    if (msgRes.data) setMessages(msgRes.data as Message[]);
    if (ttRes.data) setTimetable(ttRes.data as TimetableSlot[]);
  };

  const loadSession = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();

      if (existingProfile) {
        setProfile(existingProfile as Profile);
      } else {
        const meta = session.user.user_metadata || {};
        const fallbackProfile: Profile = {
          id: session.user.id,
          email: session.user.email || "",
          full_name: (meta.full_name as string) || "EduSphere User",
          role: (meta.role as Role) || "student",
        };
        await supabase.from("profiles").upsert(fallbackProfile);
        setProfile(fallbackProfile);
      }
      await loadErpData();
    } else {
      setProfile(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSession();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      loadSession();
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMessage("");
    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, role: signupRole } },
      });
      if (error) {
        setAuthMessage(error.message);
        return;
      }
      if (data.user && data.session) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          email,
          full_name: fullName,
          role: signupRole,
        });
      } else {
        setAuthMessage("Account created! Check your email to confirm, then sign in.");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthMessage(error.message);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setStatusBanner("");
  };

  // Student & Fee actions
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const nextRoll = students.length > 0 ? Math.max(...students.map((s) => s.roll)) + 1 : 1;
    const newId = `STU-${100 + nextRoll}`;
    const { error } = await supabase.from("students").insert({
      id: newId,
      roll: nextRoll,
      name: newName.trim(),
      grade: newGrade.trim() || "8-A",
      attendance_pct: 100,
      fee_due: Number(newFeeDue) || 0,
      present_today: true,
      math_marks: 0,
      science_marks: 0,
    });
    if (!error) {
      setNewName("");
      setStatusBanner(`Added ${newName.trim()} (${newId}) to database.`);
      await loadErpData();
    }
  };

  const handleClearFee = async (studentId: string) => {
    const { error } = await supabase.from("students").update({ fee_due: 0 }).eq("id", studentId);
    if (!error) {
      setStatusBanner("Fee payment recorded in database.");
      await loadErpData();
    }
  };

  const handleLeaveDecision = async (leaveId: string, decision: "Approved" | "Rejected") => {
    const { error } = await supabase.from("leave_requests").update({ status: decision }).eq("id", leaveId);
    if (!error) {
      setStatusBanner(`Leave request marked as ${decision}.`);
      await loadErpData();
    }
  };

  const toggleLocalAttendance = (id: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, present_today: !s.present_today } : s))
    );
  };

  const saveAllAttendance = async () => {
    await Promise.all(
      students.map((s) =>
        supabase.from("students").update({ present_today: s.present_today }).eq("id", s.id)
      )
    );
    setStatusBanner("Today's attendance saved permanently to database.");
  };

  const updateLocalMarks = (id: string, field: "math_marks" | "science_marks", value: number) => {
    const clamped = Math.max(0, Math.min(100, isNaN(value) ? 0 : value));
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: clamped } : s)));
  };

  const saveAllMarks = async () => {
    await Promise.all(
      students.map((s) =>
        supabase
          .from("students")
          .update({ math_marks: s.math_marks, science_marks: s.science_marks })
          .eq("id", s.id)
      )
    );
    setStatusBanner("Marks saved permanently to database.");
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveDate || !leaveReason.trim()) return;
    const { error } = await supabase.from("leave_requests").insert({
      child_name: selectedChild,
      leave_date: leaveDate,
      reason: leaveReason.trim(),
      status: "Pending",
    });
    if (!error) {
      setLeaveDate("");
      setLeaveReason("");
      setStatusBanner("Leave request sent and saved.");
      await loadErpData();
    }
  };

  // Communication actions
  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !annTitle.trim() || !annBody.trim()) return;
    const { error } = await supabase.from("announcements").insert({
      title: annTitle.trim(),
      body: annBody.trim(),
      audience: annAudience,
      author_name: profile.full_name,
    });
    if (!error) {
      setAnnTitle("");
      setAnnBody("");
      setStatusBanner("Announcement published to portal.");
      await loadErpData();
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !msgSubject.trim() || !msgBody.trim()) return;
    const { error } = await supabase.from("messages").insert({
      sender_name: profile.full_name,
      sender_role: profile.role,
      recipient_role: msgRecipient,
      subject: msgSubject.trim(),
      body: msgBody.trim(),
    });
    if (!error) {
      setMsgSubject("");
      setMsgBody("");
      setStatusBanner("Message sent and saved.");
      await loadErpData();
    }
  };

  // Timetable actions
  const handleAddTimetable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttSubject.trim() || !ttTeacher.trim()) return;
    const { error } = await supabase.from("timetable").insert({
      grade: ttGrade,
      day_of_week: ttDay,
      time_slot: ttTime,
      subject: ttSubject.trim(),
      teacher_name: ttTeacher.trim(),
      room: ttRoom.trim() || "Room 204",
    });
    if (!error) {
      setTtSubject("");
      setTtTeacher("");
      setStatusBanner("Timetable slot added.");
      await loadErpData();
    }
  };

  const handleDeleteTimetable = async (id: string) => {
    const { error } = await supabase.from("timetable").delete().eq("id", id);
    if (!error) {
      setStatusBanner("Timetable slot removed.");
      await loadErpData();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        Loading EduSphere...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white">
              ES
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">EduSphere ERP</h1>
              <p className="text-xs text-slate-500">
                {isSignUp ? "Create your school portal account" : "Sign in to your portal"}
              </p>
            </div>
          </div>

          {authMessage && (
            <div className="mb-4 rounded-xl bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
              {authMessage}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {isSignUp && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Monisha R"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Role</label>
                  <select
                    value={signupRole}
                    onChange={(e) => setSignupRole(e.target.value as Role)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="admin">Administrator</option>
                    <option value="teacher">Teacher</option>
                    <option value="student">Student</option>
                    <option value="parent">Parent</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@school.edu"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {isSignUp ? "Create Account" : "Sign In"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            {isSignUp ? "Already have an account?" : "New to EduSphere?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setAuthMessage("");
              }}
              className="font-semibold text-indigo-600 hover:underline"
            >
              {isSignUp ? "Sign In" : "Create Account"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.id.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalDue = students.reduce((sum, s) => sum + s.fee_due, 0);
  const presentCount = students.filter((s) => s.present_today).length;
  const lowAttendanceCount = students.filter((s) => s.attendance_pct < 75).length;
  const activeStudent = students.find((s) => s.name === selectedChild) || students[0];
  const filteredTimetable = timetable.filter(
    (slot) => filterDay === "All" || slot.day_of_week === filterDay
  );

  const avgScore = activeStudent
    ? Math.round((activeStudent.math_marks + activeStudent.science_marks) / 2)
    : 0;
  const overallGrade =
    avgScore >= 90 ? "A+" : avgScore >= 80 ? "A" : avgScore >= 70 ? "B" : avgScore >= 60 ? "C" : "D";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar (hidden when printing) */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white">
              ES
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">EduSphere ERP</h1>
              <p className="text-xs text-slate-500">
                {profile.full_name} · <span className="font-semibold uppercase">{profile.role}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "dashboard", label: "Dashboard" },
                { id: "timetable", label: "Timetable" },
                { id: "communication", label: "Communication" },
                { id: "documents", label: "Report Card & Receipt" },
              ] as { id: Tab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
                  activeTab === t.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t.label}
              </button>
            ))}
            <button
              onClick={handleSignOut}
              className="ml-2 rounded-xl border border-slate-300 px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {statusBanner && (
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 print:hidden">
            {statusBanner}
          </div>
        )}

        {/* TAB 1: ROLE DASHBOARD */}
        {activeTab === "dashboard" && (
          <>
            {profile.role === "admin" && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium uppercase text-slate-500">Present Today</p>
                    <p className="mt-2 text-2xl font-bold">
                      {presentCount} / {students.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium uppercase text-slate-500">Pending Fees</p>
                    <p className="mt-2 text-2xl font-bold">₹{totalDue.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium uppercase text-slate-500">Below 75% Attendance</p>
                    <p className="mt-2 text-2xl font-bold text-rose-600">{lowAttendanceCount}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium uppercase text-slate-500">Pending Leaves</p>
                    <p className="mt-2 text-2xl font-bold text-indigo-600">
                      {leaveRequests.filter((l) => l.status === "Pending").length}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleAddStudent}
                  className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="min-w-[180px] flex-1">
                    <label className="mb-1 block text-xs font-medium text-slate-600">New Student Name</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Student full name"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="w-28">
                    <label className="mb-1 block text-xs font-medium text-slate-600">Class</label>
                    <input
                      type="text"
                      value={newGrade}
                      onChange={(e) => setNewGrade(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="w-32">
                    <label className="mb-1 block text-xs font-medium text-slate-600">Fee Due (₹)</label>
                    <input
                      type="number"
                      value={newFeeDue}
                      onChange={(e) => setNewFeeDue(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    + Add Student
                  </button>
                </form>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold">Student Directory & Fees</h3>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name or ID..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm sm:w-64"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="py-3 pr-4">ID</th>
                          <th className="py-3 pr-4">Name</th>
                          <th className="py-3 pr-4">Class</th>
                          <th className="py-3 pr-4">Attendance</th>
                          <th className="py-3 pr-4">Fee Due</th>
                          <th className="py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((s) => (
                          <tr key={s.id}>
                            <td className="py-3 pr-4 font-mono text-xs text-slate-500">{s.id}</td>
                            <td className="py-3 pr-4 font-medium">{s.name}</td>
                            <td className="py-3 pr-4">{s.grade}</td>
                            <td className="py-3 pr-4">{s.attendance_pct}%</td>
                            <td className="py-3 pr-4">₹{s.fee_due.toLocaleString("en-IN")}</td>
                            <td className="py-3">
                              {s.fee_due > 0 ? (
                                <button
                                  onClick={() => handleClearFee(s.id)}
                                  className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                >
                                  Mark Paid
                                </button>
                              ) : (
                                <span className="text-xs font-medium text-emerald-600">Cleared</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="mb-4 text-lg font-semibold">Parent Leave Requests</h3>
                  <div className="space-y-2.5">
                    {leaveRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                      >
                        <div>
                          <p className="font-medium">
                            {req.child_name} · <span className="text-slate-500">{req.leave_date}</span>
                          </p>
                          <p className="text-xs text-slate-500">{req.reason}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {req.status === "Pending" ? (
                            <>
                              <button
                                onClick={() => handleLeaveDecision(req.id, "Approved")}
                                className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleLeaveDecision(req.id, "Rejected")}
                                className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-medium text-white"
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                              {req.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {profile.role === "teacher" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Quick Attendance — Class 8-A</h3>
                      <p className="text-xs text-slate-500">Tap any student to toggle Present / Absent.</p>
                    </div>
                    <button
                      onClick={saveAllAttendance}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      Save Attendance
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {students.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => toggleLocalAttendance(s.id)}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:bg-slate-50"
                      >
                        <span className="text-sm font-medium">
                          #{s.roll} {s.name}
                        </span>
                        <span
                          className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                            s.present_today ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {s.present_today ? "Present" : "Absent"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Marks Entry (Out of 100)</h3>
                      <p className="text-xs text-slate-500">Edit Math & Science scores and save.</p>
                    </div>
                    <button
                      onClick={saveAllMarks}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      Save Marks
                    </button>
                  </div>
                  <div className="space-y-3">
                    {students.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-2.5"
                      >
                        <span className="text-sm font-medium">{s.name}</span>
                        <div className="flex items-center gap-3 text-xs">
                          <label className="flex items-center gap-1">
                            Math:
                            <input
                              type="number"
                              value={s.math_marks}
                              onChange={(e) => updateLocalMarks(s.id, "math_marks", Number(e.target.value))}
                              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center text-sm"
                            />
                          </label>
                          <label className="flex items-center gap-1">
                            Sci:
                            <input
                              type="number"
                              value={s.science_marks}
                              onChange={(e) => updateLocalMarks(s.id, "science_marks", Number(e.target.value))}
                              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center text-sm"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {profile.role === "student" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="mb-4 text-lg font-semibold">Subject Attendance Buffer (75% Rule)</h3>
                  <div className="space-y-3">
                    {SUBJECT_ATTENDANCE.map((item) => {
                      const pct = Math.round((item.attended / item.total) * 100);
                      const safeToMiss = Math.max(0, Math.floor(item.attended / 0.75 - item.total));
                      return (
                        <div key={item.subject} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium">{item.subject}</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full ${pct >= 75 ? "bg-indigo-600" : "bg-rose-500"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="text-xs text-slate-500">Safe to miss: {safeToMiss} class(es)</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {activeStudent && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="mb-2 text-lg font-semibold">Latest Exam Marks ({activeStudent.name})</h3>
                    <p className="text-sm text-slate-600">
                      Mathematics: <strong>{activeStudent.math_marks}/100</strong> · Science:{" "}
                      <strong>{activeStudent.science_marks}/100</strong>
                    </p>
                    <button
                      onClick={() => setActiveTab("documents")}
                      className="mt-4 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      Open Printable Report Card →
                    </button>
                  </div>
                )}
              </div>
            )}

            {profile.role === "parent" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="text-2xl font-bold">Parent Portal</h2>
                  <select
                    value={selectedChild}
                    onChange={(e) => setSelectedChild(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.grade})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  {activeStudent && (
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="text-lg font-semibold">Fees & Summary — {activeStudent.name}</h3>
                      <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
                        <div>
                          <p className="text-xs uppercase text-slate-500">Fee Balance</p>
                          <p className="text-xl font-bold">₹{activeStudent.fee_due.toLocaleString("en-IN")}</p>
                        </div>
                        {activeStudent.fee_due > 0 ? (
                          <button
                            onClick={() => handleClearFee(activeStudent.id)}
                            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                          >
                            Pay Now
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setDocType("receipt");
                              setActiveTab("documents");
                            }}
                            className="rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                          >
                            View Fee Receipt
                          </button>
                        )}
                      </div>
                      <div className="rounded-xl border border-slate-200 p-4 text-sm">
                        <p className="font-medium">Term 1 Performance</p>
                        <p className="mt-1 text-xs text-slate-600">
                          Math: {activeStudent.math_marks}/100 · Science: {activeStudent.science_marks}/100 ·
                          Attendance: {activeStudent.attendance_pct}%
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="mb-3 text-lg font-semibold">Submit Leave Request</h3>
                    <form onSubmit={handleSubmitLeave} className="space-y-3">
                      <input
                        type="date"
                        value={leaveDate}
                        onChange={(e) => setLeaveDate(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                        required
                      />
                      <input
                        type="text"
                        value={leaveReason}
                        onChange={(e) => setLeaveReason(e.target.value)}
                        placeholder="Reason for leave..."
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                        required
                      />
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                      >
                        Send to School
                      </button>
                    </form>

                    <div className="mt-4 space-y-2">
                      {leaveRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span>
                            <strong>{req.child_name}</strong> ({req.leave_date}) — {req.reason}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                            {req.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 2: TIMETABLE MANAGEMENT */}
        {activeTab === "timetable" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">Timetable Management</h2>
                <p className="text-sm text-slate-500">Live class schedule synced across all portals.</p>
              </div>
              <select
                value={filterDay}
                onChange={(e) => setFilterDay(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium"
              >
                <option value="All">All Days</option>
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
              </select>
            </div>

            {profile.role === "admin" && (
              <form
                onSubmit={handleAddTimetable}
                className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3 lg:grid-cols-6"
              >
                <input
                  type="text"
                  value={ttGrade}
                  onChange={(e) => setTtGrade(e.target.value)}
                  placeholder="Class (8-A)"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={ttDay}
                  onChange={(e) => setTtDay(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option>Monday</option>
                  <option>Tuesday</option>
                  <option>Wednesday</option>
                  <option>Thursday</option>
                  <option>Friday</option>
                </select>
                <input
                  type="text"
                  value={ttTime}
                  onChange={(e) => setTtTime(e.target.value)}
                  placeholder="Time slot"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={ttSubject}
                  onChange={(e) => setTtSubject(e.target.value)}
                  placeholder="Subject"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <input
                  type="text"
                  value={ttTeacher}
                  onChange={(e) => setTtTeacher(e.target.value)}
                  placeholder="Teacher name"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ttRoom}
                    onChange={(e) => setTtRoom(e.target.value)}
                    placeholder="Room"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Add
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-3 pr-4">Day</th>
                      <th className="py-3 pr-4">Time</th>
                      <th className="py-3 pr-4">Class</th>
                      <th className="py-3 pr-4">Subject</th>
                      <th className="py-3 pr-4">Teacher</th>
                      <th className="py-3 pr-4">Room</th>
                      {profile.role === "admin" && <th className="py-3">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTimetable.map((slot) => (
                      <tr key={slot.id}>
                        <td className="py-3 pr-4 font-medium">{slot.day_of_week}</td>
                        <td className="py-3 pr-4 text-slate-600">{slot.time_slot}</td>
                        <td className="py-3 pr-4">{slot.grade}</td>
                        <td className="py-3 pr-4 font-semibold text-indigo-700">{slot.subject}</td>
                        <td className="py-3 pr-4">{slot.teacher_name}</td>
                        <td className="py-3 pr-4">{slot.room}</td>
                        {profile.role === "admin" && (
                          <td className="py-3">
                            <button
                              onClick={() => handleDeleteTimetable(slot.id)}
                              className="text-xs font-medium text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ANNOUNCEMENTS & COMMUNICATION */}
        {activeTab === "communication" && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Announcements */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-lg font-semibold">School Circulars & Announcements</h3>

              {(profile.role === "admin" || profile.role === "teacher") && (
                <form onSubmit={handlePostAnnouncement} className="space-y-3 rounded-xl bg-slate-50 p-4">
                  <input
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Circular title..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    required
                  />
                  <textarea
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder="Write announcement details..."
                    rows={2}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    required
                  />
                  <div className="flex items-center justify-between gap-3">
                    <select
                      value={annAudience}
                      onChange={(e) => setAnnAudience(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="All">All Users</option>
                      <option value="Parents">Parents</option>
                      <option value="Students">Students</option>
                      <option value="Teachers">Teachers</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      Publish
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-slate-900">{a.title}</h4>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                        {a.audience}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">{a.body}</p>
                    <p className="mt-2 text-xs text-slate-400">Posted by {a.author_name}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Direct Messaging */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-lg font-semibold">Direct Messages</h3>
              <form onSubmit={handleSendMessage} className="space-y-3 rounded-xl bg-slate-50 p-4">
                <div className="flex gap-2">
                  <select
                    value={msgRecipient}
                    onChange={(e) => setMsgRecipient(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="admin">To: Admin</option>
                    <option value="teacher">To: Teacher</option>
                    <option value="parent">To: Parent</option>
                    <option value="student">To: Student</option>
                  </select>
                  <input
                    type="text"
                    value={msgSubject}
                    onChange={(e) => setMsgSubject(e.target.value)}
                    placeholder="Subject..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    required
                  />
                </div>
                <textarea
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Write your message..."
                  rows={2}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  required
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Send Message
                </button>
              </form>

              <div className="space-y-2.5">
                {messages.length === 0 && (
                  <p className="text-xs text-slate-500">No messages yet. Send the first message above.</p>
                )}
                {messages.map((m) => (
                  <div key={m.id} className="rounded-xl border border-slate-200 p-3.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{m.subject}</span>
                      <span className="text-xs uppercase text-slate-400">
                        {m.sender_role} → {m.recipient_role}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{m.body}</p>
                    <p className="mt-1 text-xs text-slate-400">From: {m.sender_name}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PRINTABLE REPORT CARDS & FEE RECEIPTS */}
        {activeTab === "documents" && activeStudent && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={selectedChild}
                  onChange={(e) => setSelectedChild(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.grade})
                    </option>
                  ))}
                </select>
                <div className="flex rounded-xl bg-slate-200 p-1">
                  <button
                    onClick={() => setDocType("report")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      docType === "report" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Report Card
                  </button>
                  <button
                    onClick={() => setDocType("receipt")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      docType === "receipt" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Fee Receipt
                  </button>
                </div>
              </div>

              <button
                onClick={() => window.print()}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Print / Save as PDF
              </button>
            </div>

            {/* Printable Sheet */}
            <div className="mx-auto max-w-3xl rounded-2xl border border-slate-300 bg-white p-8 shadow-sm print:border-0 print:shadow-none">
              <div className="flex items-center justify-between border-b border-slate-200 pb-6">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">EduSphere Public School</h2>
                  <p className="text-xs text-slate-500">Academic Year 2026–2027 · Official Document</p>
                </div>
                <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold uppercase text-indigo-700">
                  {docType === "report" ? "Term 1 Report Card" : "Official Fee Receipt"}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Student Name</p>
                  <p className="font-semibold">{activeStudent.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Student ID / Roll No.</p>
                  <p className="font-semibold">
                    {activeStudent.id} · Roll #{activeStudent.roll}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Class & Section</p>
                  <p className="font-semibold">{activeStudent.grade}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Overall Attendance</p>
                  <p className="font-semibold">{activeStudent.attendance_pct}%</p>
                </div>
              </div>

              {docType === "report" ? (
                <div className="mt-6">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5">Subject</th>
                        <th className="py-2.5">Marks Obtained</th>
                        <th className="py-2.5">Max Marks</th>
                        <th className="py-2.5">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-3 font-medium">Mathematics</td>
                        <td className="py-3">{activeStudent.math_marks}</td>
                        <td className="py-3">100</td>
                        <td className="py-3 font-semibold">
                          {activeStudent.math_marks >= 90
                            ? "A+"
                            : activeStudent.math_marks >= 80
                            ? "A"
                            : "B"}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 font-medium">Science</td>
                        <td className="py-3">{activeStudent.science_marks}</td>
                        <td className="py-3">100</td>
                        <td className="py-3 font-semibold">
                          {activeStudent.science_marks >= 90
                            ? "A+"
                            : activeStudent.science_marks >= 80
                            ? "A"
                            : "B"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200 p-4 text-sm">
                    <span>
                      <strong>Overall Average:</strong> {avgScore}%
                    </span>
                    <span>
                      <strong>Final Grade:</strong>{" "}
                      <span className="font-bold text-indigo-700">{overallGrade}</span>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5">Fee Component</th>
                        <th className="py-2.5">Amount</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-3 font-medium">Annual Tuition & Lab Fee (2026–27)</td>
                        <td className="py-3">₹12,000</td>
                        <td className="py-3">Assessed</td>
                      </tr>
                      <tr>
                        <td className="py-3 font-medium">Remaining Balance Due</td>
                        <td className="py-3 font-bold">₹{activeStudent.fee_due.toLocaleString("en-IN")}</td>
                        <td className="py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              activeStudent.fee_due === 0
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {activeStudent.fee_due === 0 ? "PAID IN FULL" : "BALANCE PENDING"}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-10 flex justify-between border-t border-slate-200 pt-4 text-xs text-slate-400">
                <span>Generated electronically via EduSphere ERP</span>
                <span>Authorized Signatory</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}