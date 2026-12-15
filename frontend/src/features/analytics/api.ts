import { z } from "zod";
import { groups, students } from "../attendance/model";
export const WeeklySchema = z.object({
  week: z.string(),
  attended: z.number(),
  missed: z.number(),
});
export const PerformanceSchema = z.object({
  id: z.string(),
  subject: z.string(),
  type: z.string(),
  deadline: z.string(),
  score: z.number().nullable(),
  maxScore: z.number(),
  status: z.enum(["submitted", "pending", "overdue"]),
});
export type Performance = z.infer<typeof PerformanceSchema>;
export type MockMode = "success" | "empty" | "error";
const wait = () => new Promise((r) => setTimeout(r, 300));
const mode = (): MockMode =>
  (localStorage.getItem("analytics_mock_mode") as MockMode) || "success";
const weekly = [
  { week: "25 ???", attended: 18, missed: 2 },
  { week: "02 ???", attended: 16, missed: 4 },
  { week: "09 ???", attended: 19, missed: 1 },
];
const weekdays = [
  { day: "??", attended: 17, missed: 2 },
  { day: "??", attended: 20, missed: 1 },
  { day: "??", attended: 15, missed: 4 },
  { day: "??", attended: 19, missed: 2 },
  { day: "??", attended: 14, missed: 5 },
];
const slots = [
  { time: "09:00", missed: 2, total: 12 },
  { time: "10:40", missed: 1, total: 12 },
  { time: "12:30", missed: 5, total: 12 },
  { time: "14:20", missed: 2, total: 12 },
];
export const analyticsApi = {
  async stats(groupId = "all", studentId = "all") {
    await wait();
    if (mode() === "error")
      throw new Error("???????????????????????? ?????????????????????.");
    if (mode() === "empty")
      return { students: [], weekly: [], byGroup: [], weekdays: [], slots: [] };
    const list = (
      groupId === "all"
        ? students
        : students.filter((s) => s.groupId === groupId)
    ).filter((s) => studentId === "all" || s.id === studentId);
    return {
      students: list,
      weekly,
      weekdays,
      slots,
      byGroup: groups.map((g) => {
        const m = students.filter((s) => s.groupId === g.id);
        const missed = m.reduce((n, s) => n + s.missed, 0);
        const total = m.reduce((n, s) => n + s.totalLessons, 0);
        return {
          name: g.name,
          students: m.length,
          missed,
          rate: total ? Math.round((1 - missed / total) * 100) : 0,
        };
      }),
    };
  },
  async performance() {
    await wait();
    if (mode() === "error")
      throw new Error("???????????????????????? ???????????????????????.");
    if (mode() === "empty") return [];
    return [
      PerformanceSchema.parse({
        id: "p1",
        subject: "??????????????????",
        type: "???????????? ??????",
        deadline: "2026-12-12",
        score: 18,
        maxScore: 20,
        status: "submitted",
      }),
      PerformanceSchema.parse({
        id: "p2",
        subject: "????????",
        type: "???????????",
        deadline: "2026-12-18",
        score: null,
        maxScore: 30,
        status: "pending",
      }),
      PerformanceSchema.parse({
        id: "p3",
        subject: "???? ??????",
        type: "????????????",
        deadline: "2026-12-05",
        score: 12,
        maxScore: 20,
        status: "overdue",
      }),
    ];
  },
};
export const AzololysApi = analyticsApi;
