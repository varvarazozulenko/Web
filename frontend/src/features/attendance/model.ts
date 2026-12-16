import { z } from "zod";

export const GroupSchema = z.object({ id: z.string(), name: z.string() });
export const StudentSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  groupId: z.string(),
  photoUrl: z.string().optional(),
  totalLessons: z.number(),
  missed: z.number(),
  excused: z.number(),
});
export const AttendanceRecordSchema = z.object({
  id: z.string(),
  studentId: z.string(),
  date: z.string(),
  subject: z.string(),
  teacher: z.string(),
  room: z.string(),
  status: z.enum(["present", "unexcused", "excused", "sick"]),
  time: z.string(),
});
export type Group = z.infer<typeof GroupSchema>;
export type Student = z.infer<typeof StudentSchema>;
export type AttendanceRecord = z.infer<typeof AttendanceRecordSchema>;

export const groups: Group[] = [
  { id: "it-924-1", name: "ИТ-9.24.1" },
  { id: "it-924-2", name: "ИТ-9.24.2" },
  { id: "pi-924-1", name: "ПИ-9.24.1" },
];
export const students: Student[] = [
  {
    id: "s1",
    fullName: "Иванов Иван Иванович",
    groupId: "it-924-1",
    totalLessons: 20,
    missed: 2,
    excused: 1,
  },
  {
    id: "s2",
    fullName: "Петрова Анна Сергеевна",
    groupId: "it-924-1",
    totalLessons: 20,
    missed: 0,
    excused: 0,
  },
  {
    id: "s3",
    fullName: "Смирнов Максим Олегович",
    groupId: "it-924-1",
    totalLessons: 20,
    missed: 4,
    excused: 2,
  },
  {
    id: "s4",
    fullName: "Кузнецова Мария Ильинична",
    groupId: "it-924-2",
    totalLessons: 18,
    missed: 1,
    excused: 1,
  },
  {
    id: "s5",
    fullName: "Волков Артём Андреевич",
    groupId: "it-924-2",
    totalLessons: 18,
    missed: 3,
    excused: 0,
  },
  {
    id: "s6",
    fullName: "Соколова Елена Дмитриевна",
    groupId: "pi-924-1",
    totalLessons: 16,
    missed: 0,
    excused: 0,
  },
  {
    id: "s7",
    fullName: "Морозов Даниил Романович",
    groupId: "pi-924-1",
    totalLessons: 16,
    missed: 2,
    excused: 1,
  },
];
export const records: AttendanceRecord[] = [
  {
    id: "r1",
    studentId: "s1",
    date: "2026-12-02",
    subject: "Программирование",
    teacher: "А. В. Орлова",
    room: "301",
    status: "unexcused",
    time: "09:00",
  },
  {
    id: "r2",
    studentId: "s1",
    date: "2026-12-04",
    subject: "Математика",
    teacher: "И. П. Соколов",
    room: "204",
    status: "excused",
    time: "10:40",
  },
  {
    id: "r3",
    studentId: "s1",
    date: "2026-12-09",
    subject: "Программирование",
    teacher: "А. В. Орлова",
    room: "301",
    status: "present",
    time: "09:00",
  },
  {
    id: "r4",
    studentId: "s3",
    date: "2026-12-03",
    subject: "Математика",
    teacher: "И. П. Соколов",
    room: "204",
    status: "sick",
    time: "10:40",
  },
];
const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));
export const api = {
  async groups() {
    await wait();
    return groups.map((item) => GroupSchema.parse(item));
  },
  async students(groupId: string) {
    await wait();
    return students
      .filter((s) => s.groupId === groupId)
      .map((item) => StudentSchema.parse(item));
  },
  async student(id: string) {
    await wait();
    return StudentSchema.parse(students.find((s) => s.id === id));
  },
  async attendance(id: string) {
    await wait();
    return records
      .filter((r) => r.studentId === id)
      .map((item) => AttendanceRecordSchema.parse(item));
  },
};
