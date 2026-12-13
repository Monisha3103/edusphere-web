"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Role = "admin" | "teacher" | "student" | "parent";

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

const TIMETABLE = [
  { time: "08:30 – 09:15", subject: "Mathematics", teacher: "Ms. Kavita Rao", room: "Room 204" },
  { time: "09:20 – 10:05", subject: "Science", teacher: "Mr. Arjun Mehta", room: "Lab 1" },
  { time: "10:20 – 11:05", subject: "English", teacher: "Ms. Priya Menon", room: "Room 204" },
  { time: "11:10 – 11:55", subject: "Computer Science", teacher: "Mr. Vikram Joshi", room: "CS Lab" },
];

const SUBJECT_ATTENDANCE = [
  { subject: "Mathematics", attended: 38, total: 42 },
  { subject: "Science", attended: 34, total: 40 },
  { subject: "English", attended: 30, total: 41 },
  { subject: "Computer Science", attended: 28, total: 30 },
];

export default function EduSpherePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  // Auth form state
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [signupRole, setSignupRole] = useState<Role>("admin");
  const [authMessage, setAuthMessage] = useState("");

  // ERP data state
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusBanner, setStatusBanner] = useState("");

  // Admin: Add student form
  const [newName, setNewName] = useState("");
  const [newGrade, setNewGrade] = useState("8-A");
  const [newFeeDue, setNewFeeDue] = useState("4500");

  // Parent: Leave form
  const [selectedChild, setSelectedChild] = useState("Aarav Sharma");
  const [leaveDate, setLeaveDate] = useState("");
  const [leaveReason, setLeaveReason] = useState("");

  const loadErpData = async () => {
    const [studentsRes, leavesRes] = await Promise.all([
      supabase.from("students").select("*").order("roll", { ascending: true }),
      supabase.from("leave_requests").select("*").order("created_at", { ascending: false }),
    ]);
    if (studentsRes.data) setStudents(studentsRes.data as StudentRecord[]);
    if (leavesRes.data) setLeaveRequests(leavesRes.data as LeaveRequest[]);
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

  // Admin actions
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

  // Teacher actions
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

  // Parent action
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        Loading EduSphere...
      </div>
    );
  }

  // LOGIN / SIGNUP SCREEN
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white">
              ES
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">EduSphere ERP</h1>
              <p className="text-xs text-slate-500">
                Signed in as <strong>{profile.full_name}</strong> ({profile.role.toUpperCase()})
              </p>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="rounded-xl border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {statusBanner && (
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {statusBanner}
          </div>
        )}

        {/* ADMIN PORTAL */}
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

            {/* Add Student */}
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

            {/* Student Directory */}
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

            {/* Leave Approvals */}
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

        {/* TEACHER PORTAL */}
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
                  <p className="text-xs text-slate-500">Edit Math & Science scores and click Save Marks.</p>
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

        {/* STUDENT PORTAL */}
        {profile.role === "student" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="mb-4 text-lg font-semibold">Today&apos;s Timetable</h3>
              <div className="space-y-3">
                {TIMETABLE.map((slot) => (
                  <div
                    key={slot.time}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3"
                  >
                    <div>
                      <p className="font-medium">{slot.subject}</p>
                      <p className="text-xs text-slate-500">
                        {slot.teacher} · {slot.room}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium shadow-xs">
                      {slot.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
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
                        <p className="text-xs text-slate-500">
                          Safe to miss: {safeToMiss} class(es)
                        </p>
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
                </div>
              )}
            </div>
          </div>
        )}

        {/* PARENT PORTAL */}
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
                  <h3 className="text-lg font-semibold">Fees & Report Card — {activeStudent.name}</h3>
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
                      <span className="rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                        Paid
                      </span>
                    )}
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4 text-sm">
                    <p className="font-medium">Term 1 Marks</p>
                    <p className="mt-1 text-xs text-slate-600">
                      Math: {activeStudent.math_marks}/100 · Science: {activeStudent.science_marks}/100 · Attendance:{" "}
                      {activeStudent.attendance_pct}%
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
      </main>
    </div>
  );
}