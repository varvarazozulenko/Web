import { z } from "zod";
import { apiRequest } from "../../shared/api";

export const GroupSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    course: z.number().optional(),
    specialty: z.string().nullable().optional(),
  })
  .transform(({ id, name }) => ({ id, name }));
export const StudentSchema = z
  .object({
    id: z.string().uuid(),
    full_name: z.string(),
    group_id: z.string().uuid(),
  })
  .transform(({ id, full_name, group_id }) => ({
    id,
    fullName: full_name,
    groupId: group_id,
  }));
export const AttendanceRecordSchema = z
  .object({
    id: z.string().uuid(),
    student_id: z.string().uuid(),
    lesson_date: z.string(),
    subject: z.string(),
    teacher: z.string().default(""),
    room: z.string().default(""),
    status: z.enum(["present", "unexcused", "excused", "sick"]),
    time: z.string().default(""),
  })
  .transform(({ student_id, lesson_date, ...record }) => ({
    ...record,
    studentId: student_id,
    date: lesson_date,
  }));

export type Group = z.infer<typeof GroupSchema>;
export type Student = z.infer<typeof StudentSchema>;
export type AttendanceRecord = z.infer<typeof AttendanceRecordSchema>;

export const attendanceApi = {
  groups: (signal?: AbortSignal) =>
    apiRequest("/groups", z.array(GroupSchema), { signal }),
  students: (groupId: string, signal?: AbortSignal) =>
    apiRequest(`/groups/${groupId}/students`, z.array(StudentSchema), {
      signal,
    }),
  student: (id: string, signal?: AbortSignal) =>
    apiRequest(`/students/${id}`, StudentSchema, { signal }),
  records: (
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
      `/attendance${query ? `?${query}` : ""}`,
      z.array(AttendanceRecordSchema),
      { signal },
    );
  },
};
