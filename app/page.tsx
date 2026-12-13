"use client";

import React, { useState } from "react";

type Role = "admin" | "teacher" | "student" | "parent";

interface StudentRecord {
  id: string;
  roll: number;
  name: string;
  grade: string;
  attendancePct: number;
  feeDue: number;
  presentToday: boolean;
  mathMarks: number;
  scienceMarks: number;
}

interface LeaveRequest {
  id: string;
  childName: string;
  date: string;
  reason: string;
  status: "Pending" | "Approved";
}

const INITIAL_STUDENTS: StudentRecord[] = [
  { id: "STU-101", roll: 1, name: "Aarav Sharma", grade: "8-A", attendancePct: 94, feeDue: 0, presentToday: true, mathMarks: 88, scienceMarks: 91 },
  { id: "STU-102", roll: 2, name: "Diya Patel", grade: "8-A", attendancePct: 97, feeDue: 4500, presentToday: true, mathMarks: 95, scienceMarks: 92 },
  { id: "STU-103", roll: 3, name: "Rohan Verma", grade: "8-A", attendancePct: 72, feeDue: 12000, presentToday: false, mathMarks: 64, scienceMarks: 70 },
  { id: "STU-104", roll: 4, name: "Ananya Nair", grade: "8-A", attendancePct: 89, feeDue: 0, presentToday: true, mathMarks: 82, scienceMarks: 85 },
  { id: "STU-105", roll: 5, name: "Kabir Singh", grade: "8-A", attendancePct: 76, feeDue: 4500, presentToday: true, mathMarks: 74, scienceMarks: 68 },
];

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
  const [role, setRole] = useState<Role>("admin");
  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [attendanceSaved, setAttendanceSaved] = useState(false);

  // Parent portal state
  const [selectedChild, setSelectedChild] = useState<"Aarav Sharma (8-A)" | "Diya Patel (5-B)">("Aarav Sharma (8-A)");
  const [feePaid, setFeePaid] = useState(false);
  const [leaveDate, setLeaveDate] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([
    { id: "LR-1", childName: "Aarav Sharma (8-A)", date: "2026-12-10", reason: "Family function", status: "Approved" },
  ]);

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleAttendance = (id: string) => {
    setAttendanceSaved(false);
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, presentToday: !s.presentToday } : s))
    );
  };

  const updateMathMark = (id: string, value: number) => {
    const clamped = Math.max(0, Math.min(100, isNaN(value) ? 0 : value));
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, mathMarks: clamped } : s))
    );
  };

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveDate || !leaveReason.trim()) return;
    setLeaveRequests((prev) => [
      {
        id: `LR-${prev.length + 1}`,
        childName: selectedChild,
        date: leaveDate,
        reason: leaveReason.trim(),
        status: "Pending",
      },
      ...prev,
    ]);
    setLeaveDate("");
    setLeaveReason("");
  };

  const totalDue = students.reduce((sum, s) => sum + s.feeDue, 0);
  const presentCount = students.filter((s) => s.presentToday).length;
  const lowAttendanceCount = students.filter((s) => s.attendancePct < 75).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white">
              ES
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">EduSphere ERP</h1>
              <p className="text-xs text-slate-500">Unified School Management Platform</p>
            </div>
          </div>

          {/* Role Switcher */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-100 p-1">
            {(["admin", "teacher", "student", "parent"] as Role[]).map((r) => (
              <button
                key={r}
                onClick={() => setRole(r)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium capitalize transition ${
                  role === r
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {/* ADMIN PORTAL */}
        {role === "admin" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Administrator Dashboard</h2>
              <p className="text-sm text-slate-500">Exception-first campus overview across attendance, fees, and academics.</p>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-slate-500">Present Today</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {presentCount} / {students.length}
                </p>
                <p className="mt-1 text-xs text-emerald-600">Class 8-A live count</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-slate-500">Pending Fees</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">₹{totalDue.toLocaleString("en-IN")}</p>
                <p className="mt-1 text-xs text-amber-600">3 students with dues</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-slate-500">Attendance Alerts</p>
                <p className="mt-2 text-2xl font-bold text-rose-600">{lowAttendanceCount} Student</p>
                <p className="mt-1 text-xs text-slate-500">Below 75% threshold</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-slate-500">Exam Status</p>
                <p className="mt-2 text-2xl font-bold text-indigo-600">Term 1</p>
                <p className="mt-1 text-xs text-slate-500">Report cards ready to publish</p>
              </div>
            </div>

            {/* Student Management Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">Student Directory & Fee Status</h3>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or ID..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:w-64"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-3 pr-4">ID</th>
                      <th className="py-3 pr-4">Student</th>
                      <th className="py-3 pr-4">Class</th>
                      <th className="py-3 pr-4">Attendance</th>
                      <th className="py-3 pr-4">Fee Balance</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-mono text-xs text-slate-500">{s.id}</td>
                        <td className="py-3 pr-4 font-medium text-slate-900">{s.name}</td>
                        <td className="py-3 pr-4 text-slate-600">{s.grade}</td>
                        <td className="py-3 pr-4">
                          <span className={s.attendancePct < 75 ? "font-semibold text-rose-600" : "text-slate-700"}>
                            {s.attendancePct}%
                          </span>
                        </td>
                        <td className="py-3 pr-4">₹{s.feeDue.toLocaleString("en-IN")}</td>
                        <td className="py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              s.feeDue === 0
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {s.feeDue === 0 ? "Cleared" : "Due"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TEACHER PORTAL */}
        {role === "teacher" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Teacher Workspace</h2>
              <p className="text-sm text-slate-500">30-second attendance (tap only absentees) and live marks entry.</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Quick Attendance */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Quick Attendance — Class 8-A</h3>
                    <p className="text-xs text-slate-500">All students default to Present. Tap to mark Absent.</p>
                  </div>
                  <button
                    onClick={() => setAttendanceSaved(true)}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Save
                  </button>
                </div>

                {attendanceSaved && (
                  <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
                    Attendance saved: {presentCount} Present, {students.length - presentCount} Absent.
                  </div>
                )}

                <div className="space-y-2.5">
                  {students.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => toggleAttendance(s.id)}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition hover:bg-slate-50"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          #{s.roll} {s.name}
                        </p>
                        <p className="text-xs text-slate-500">Overall: {s.attendancePct}%</p>
                      </div>
                      <span
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                          s.presentToday
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {s.presentToday ? "Present" : "Absent"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Marks Entry */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-lg font-semibold">Term 1 Marks Entry — Mathematics</h3>
                <p className="mb-4 text-xs text-slate-500">Edit scores out of 100; grades update automatically.</p>

                <div className="space-y-3">
                  {students.map((s) => {
                    const grade =
                      s.mathMarks >= 90 ? "A+" : s.mathMarks >= 80 ? "A" : s.mathMarks >= 70 ? "B" : "C";
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5"
                      >
                        <span className="text-sm font-medium text-slate-800">{s.name}</span>
                        <div className="flex items-center gap-3">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={s.mathMarks}
                            onChange={(e) => updateMathMark(s.id, Number(e.target.value))}
                            className="w-20 rounded-lg border border-slate-300 px-2.5 py-1 text-center text-sm"
                          />
                          <span className="w-8 text-center text-sm font-bold text-indigo-600">{grade}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STUDENT PORTAL */}
        {role === "student" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Student Hub — Aarav Sharma (8-A)</h2>
              <p className="text-sm text-slate-500">Today&apos;s timetable, attendance buffer, and exam performance.</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Timetable */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="mb-4 text-lg font-semibold">Today&apos;s Timetable</h3>
                <div className="space-y-3">
                  {TIMETABLE.map((slot) => (
                    <div
                      key={slot.time}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{slot.subject}</p>
                        <p className="text-xs text-slate-500">
                          {slot.teacher} · {slot.room}
                        </p>
                      </div>
                      <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-xs">
                        {slot.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Attendance Buffer */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="mb-4 text-lg font-semibold">Subject Attendance Buffer (75% Rule)</h3>
                <div className="space-y-4">
                  {SUBJECT_ATTENDANCE.map((item) => {
                    const pct = Math.round((item.attended / item.total) * 100);
                    const safeToMiss = Math.max(0, Math.floor(item.attended / 0.75 - item.total));
                    return (
                      <div key={item.subject} className="space-y-1.5">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-slate-800">{item.subject}</span>
                          <span className="font-semibold text-slate-700">
                            {pct}% ({item.attended}/{item.total})
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 75 ? "bg-indigo-600" : "bg-rose-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-xs text-slate-500">
                          {pct >= 75
                            ? `You can miss ${safeToMiss} more class(es) and stay above 75%.`
                            : "Below 75% — attend upcoming classes."}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PARENT PORTAL */}
        {role === "parent" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Parent Portal</h2>
                <p className="text-sm text-slate-500">Switch between children, pay fees, and submit leave requests.</p>
              </div>
              <select
                value={selectedChild}
                onChange={(e) =>
                  setSelectedChild(e.target.value as "Aarav Sharma (8-A)" | "Diya Patel (5-B)")
                }
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium"
              >
                <option value="Aarav Sharma (8-A)">Aarav Sharma (8-A)</option>
                <option value="Diya Patel (5-B)">Diya Patel (5-B)</option>
              </select>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Fees & Report Card */}
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-lg font-semibold">Fees & Report Cards — {selectedChild}</h3>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
                  <div>
                    <p className="text-xs uppercase text-slate-500">Term 2 Tuition Fee</p>
                    <p className="text-xl font-bold text-slate-900">{feePaid ? "₹0 (Paid)" : "₹4,500"}</p>
                  </div>
                  <button
                    onClick={() => setFeePaid(true)}
                    disabled={feePaid}
                    className={`rounded-xl px-4 py-2 text-sm font-medium text-white ${
                      feePaid ? "bg-emerald-600" : "bg-indigo-600 hover:bg-indigo-700"
                    }`}
                  >
                    {feePaid ? "Receipt Ready" : "Pay Now"}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-sm font-medium text-slate-900">Term 1 Report Card</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Overall Score: 89.5% · Rank: 4th in Class · Teacher Remark: Consistent improvement in Science.
                  </p>
                </div>
              </div>

              {/* Leave Request */}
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
                    Send to Class Teacher
                  </button>
                </form>

                <div className="mt-4 space-y-2">
                  {leaveRequests.map((req) => (
                    <div key={req.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                      <span>
                        <strong>{req.date}</strong> — {req.reason}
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