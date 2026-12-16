import { z } from "zod";
import { apiRequest } from "../../shared/api";

export const AnalyticsSchema = z.object({
  students: z.array(
    z
      .object({
        id: z.string().uuid(),
        full_name: z.string(),
        group_id: z.string().uuid(),
        total_lessons: z.number(),
        missed: z.number(),
        unexcused: z.number(),
        excused: z.number(),
        sick: z.number(),
        attendance_rate: z.number().nullable(),
      })
      .transform((item) => ({
        id: item.id,
        fullName: item.full_name,
        groupId: item.group_id,
        totalLessons: item.total_lessons,
        missed: item.missed,
        unexcused: item.unexcused,
        excused: item.excused,
        sick: item.sick,
        attendanceRate: item.attendance_rate,
      })),
  ),
  weekly: z.array(
    z.object({ week: z.string(), attended: z.number(), missed: z.number() }),
  ),
  by_group: z.array(
    z
      .object({
        id: z.string().uuid(),
        name: z.string(),
        students: z.number(),
        missed: z.number(),
        total_lessons: z.number(),
        rate: z.number().nullable(),
      })
      .transform((item) => ({ ...item, totalLessons: item.total_lessons })),
  ),
  weekdays: z.array(
    z.object({
      day: z.number().int().min(0).max(6),
      attended: z.number(),
      missed: z.number(),
    }),
  ),
  slots: z.array(
    z.object({ time: z.string(), attended: z.number(), missed: z.number() }),
  ),
  comparison: z.object({
    from: z.string().nullable(),
    to: z.string().nullable(),
    attended: z.number(),
    missed: z.number(),
  }),
});

export const PerformanceSchema = z
  .object({
    id: z.string().uuid(),
    student_id: z.string().uuid(),
    subject: z.string(),
    checkpoint_type: z.string(),
    deadline: z.string(),
    score: z.number().nullable(),
    max_score: z.number().int(),
    status: z.enum(["submitted", "pending", "overdue"]),
  })
  .transform(({ student_id, checkpoint_type, max_score, ...item }) => ({
    ...item,
    studentId: student_id,
    type: checkpoint_type,
    maxScore: max_score,
  }));
export type Performance = z.infer<typeof PerformanceSchema>;

const PerformanceFiltersSchema = z.object({
  groupId: z.string(),
  studentId: z.string(),
  status: z.enum(["all", "submitted", "pending", "overdue"]),
});
export type PerformanceFilters = z.infer<typeof PerformanceFiltersSchema>;
export type PerformanceQueryFilters = Partial<PerformanceFilters> & {
  from?: string;
  to?: string;
};
export const analyticsApi = {
  stats: (
    filters: {
      groupId?: string;
      studentId?: string;
      from?: string;
      to?: string;
    },
    signal?: AbortSignal,
  ) => {
    const params = new URLSearchParams();
    if (filters.groupId) params.set("group_id", filters.groupId);
    if (filters.studentId) params.set("student_id", filters.studentId);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    const query = params.toString();
    return apiRequest(
      `/statistics/attendance${query ? `?${query}` : ""}`,
      AnalyticsSchema,
      { signal },
    );
  },
  performance: (filters: PerformanceQueryFilters, signal?: AbortSignal) => {
    const params = new URLSearchParams();
    if (filters.groupId && filters.groupId !== "all")
      params.set("group_id", filters.groupId);
    if (filters.studentId && filters.studentId !== "all")
      params.set("student_id", filters.studentId);
    if (filters.status && filters.status !== "all")
      params.set("status", filters.status);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    const query = params.toString();
    return apiRequest(
      `/performance${query ? `?${query}` : ""}`,
      z.array(PerformanceSchema),
      { signal },
    );
  },
};
