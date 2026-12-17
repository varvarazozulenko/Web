import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { attendanceApi } from "../attendance/model";
import { analyticsApi } from "./api";
import { Heading } from "../../components/Heading";

const FilterSchema = z
  .object({
    groupId: z.string(),
    studentId: z.string(),
    from: z.string(),
    to: z.string(),
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    path: ["to"],
    message: "Дата окончания должна быть не раньше даты начала",
  });
type Filters = z.infer<typeof FilterSchema>;
const weekdayNames = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function Statistics() {
  const groupsQuery = useQuery({
    queryKey: ["groups"],
    queryFn: ({ signal }) => attendanceApi.groups(signal),
    staleTime: 30_000,
  });
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useForm<Filters>({
    resolver: zodResolver(FilterSchema),
    mode: "onChange",
    defaultValues: {
      groupId: "all",
      studentId: "all",
      from: toIsoDate(monthStart),
      to: toIsoDate(today),
    },
  });
  const { groupId, studentId, from, to } = watch();
  const studentsQuery = useQuery({
    queryKey: ["students", groupId],
    queryFn: async ({ signal }) => {
      if (groupId === "all")
        return (
          await Promise.all(
            (groupsQuery.data ?? []).map((group) =>
              attendanceApi.students(group.id, signal),
            ),
          )
        ).flat();
      return attendanceApi.students(groupId, signal);
    },
    enabled: groupsQuery.isSuccess,
    staleTime: 30_000,
  });
  useEffect(() => {
    if (
      studentId !== "all" &&
      !studentsQuery.data?.some((student) => student.id === studentId)
    )
      setValue("studentId", "all");
  }, [studentId, studentsQuery.data, setValue]);
  const query = useQuery({
    queryKey: ["statistics", groupId, studentId, from, to],
    queryFn: ({ signal }) =>
      analyticsApi.stats(
        {
          groupId: groupId === "all" ? undefined : groupId,
          studentId: studentId === "all" ? undefined : studentId,
          from: from || undefined,
          to: to || undefined,
        },
        signal,
      ),
    enabled: groupsQuery.isSuccess && !errors.to,
    staleTime: 30_000,
  });
  const data = query.data;
  const error = groupsQuery.error ?? studentsQuery.error ?? query.error;
  const refresh = () =>
    Promise.all([
      groupsQuery.refetch(),
      studentsQuery.refetch(),
      query.refetch(),
    ]);
  const totals = data?.students.reduce(
    (sum, item) => ({
      lessons: sum.lessons + item.totalLessons,
      missed: sum.missed + item.missed,
      excused: sum.excused + item.excused,
    }),
    { lessons: 0, missed: 0, excused: 0 },
  );
  const attendanceRate = totals?.lessons
    ? Math.round(((totals.lessons - totals.missed) / totals.lessons) * 100)
    : null;
  return (
    <>
      <Heading
        title="Статистика"
        description="Пропуски, недельная динамика и анализ проблемных временных окон."
      />
      <section className="panel analytics-toolbar">
        <label className="field">
          <span className="field-label">Группа</span>
          <select className="text-input" {...register("groupId")}>
            <option value="all">Все группы</option>
            {(groupsQuery.data ?? []).map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Студент</span>
          <select className="text-input" {...register("studentId")}>
            <option value="all">Все студенты</option>
            {(studentsQuery.data ?? []).map((student) => (
              <option key={student.id} value={student.id}>
                {student.fullName}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Период с</span>
          <input className="text-input" type="date" {...register("from")} />
        </label>
        <label className="field">
          <span className="field-label">Период по</span>
          <input className="text-input" type="date" {...register("to")} />
        </label>
        <button
          className="secondary-button"
          type="button"
          disabled={
            groupsQuery.isFetching ||
            studentsQuery.isFetching ||
            query.isFetching
          }
          onClick={() => void refresh()}
        >
          {groupsQuery.isFetching ||
          studentsQuery.isFetching ||
          query.isFetching
            ? "Обновление…"
            : "Обновить"}
        </button>
        {query.dataUpdatedAt > 0 && (
          <span className="hint">
            Обновлено{" "}
            {new Date(query.dataUpdatedAt).toLocaleTimeString("ru-RU")}
          </span>
        )}
      </section>
      {errors.to && <p className="field-error">{errors.to.message}</p>}
      {error && (
        <section className="panel error-box" role="alert">
          <p>{error.message}</p>
          <button
            className="text-action"
            disabled={query.isFetching}
            type="button"
            onClick={() => void refresh()}
          >
            Повторить
          </button>
        </section>
      )}
      {!data &&
        !error &&
        (groupsQuery.isLoading ||
          studentsQuery.isLoading ||
          query.isLoading) && (
          <section className="panel">
            <p className="hint">Загрузка статистики…</p>
          </section>
        )}
      {!errors.to && data && data.students.length === 0 && (
        <section className="panel">
          <p className="hint">Нет данных за выбранный период и фильтры.</p>
        </section>
      )}
      {!errors.to && data && data.students.length > 0 && totals && (
        <>
          <section className="analytics-grid">
            {[
              ["Студентов", data.students.length],
              ["Пропусков всего", totals.missed],
              [
                "Неуважительно",
                data.students.reduce(
                  (sum, student) => sum + student.unexcused,
                  0,
                ),
              ],
              [
                "По болезни",
                data.students.reduce((sum, student) => sum + student.sick, 0),
              ],
              ["По уважительной причине", totals.excused],
              [
                "Средняя явка",
                attendanceRate === null ? "—" : `${attendanceRate}%`,
              ],
            ].map(([label, value]) => (
              <div className="panel analytics-stat" key={String(label)}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </section>
          <section className="panel table-wrap">
            <h2>Пропуски по студентам</h2>
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>ФИО</th>
                  <th>Группа</th>
                  <th>Всего</th>
                  <th>Неуважительно</th>
                  <th>Уважительно</th>
                  <th>Болезнь</th>
                  <th>Явка</th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((student) => (
                  <tr key={student.id}>
                    <td title={student.fullName}>{student.fullName}</td>
                    <td
                      title={
                        groupsQuery.data?.find(
                          (group) => group.id === student.groupId,
                        )?.name ?? "—"
                      }
                    >
                      {groupsQuery.data?.find(
                        (group) => group.id === student.groupId,
                      )?.name ?? "—"}
                    </td>
                    <td>{student.missed}</td>
                    <td>{student.unexcused}</td>
                    <td>{student.excused}</td>
                    <td>{student.sick}</td>
                    <td>
                      {student.attendanceRate === null
                        ? "—"
                        : `${student.attendanceRate}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="analytics-columns">
            <section className="panel">
              <h2>Недельная статистика</h2>
              {data.weekly.length === 0 ? (
                <p className="hint">Нет посещений за период.</p>
              ) : (
                <>
                  <p className="hint">
                    Предыдущий период{" "}
                    {data.comparison.from && data.comparison.to
                      ? `${data.comparison.from} — ${data.comparison.to}`
                      : "не задан"}
                    : {data.comparison.attended} посещено,{" "}
                    {data.comparison.missed} пропусков.
                  </p>
                  <div className="bar-chart">
                    {data.weekly.map((week) => {
                      const total = week.attended + week.missed;
                      return (
                        <div className="bar-item" key={week.week}>
                          <div className="bar-track">
                            <i
                              style={{
                                height: `${total ? (week.attended / total) * 100 : 0}%`,
                              }}
                            />
                          </div>
                          <b>
                            {week.attended}/{total}
                          </b>
                          <small>{week.week}</small>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
            <section className="panel">
              <h2>По группам</h2>
              <div className="group-stats">
                {data.by_group.map((group) => (
                  <div key={group.id}>
                    <span title={group.name}>{group.name}</span>
                    <b>{group.rate === null ? "—" : `${group.rate}%`}</b>
                    <small>
                      {group.students} студ. · {group.missed} проп. из{" "}
                      {group.totalLessons}
                    </small>
                  </div>
                ))}
              </div>
            </section>
          </section>
          <section className="analytics-columns">
            <section className="panel">
              <h2>По дням недели</h2>
              {data.weekdays.length === 0 ? (
                <p className="hint">Нет посещений за период.</p>
              ) : (
                <div className="group-stats">
                  {data.weekdays.map((day) => {
                    const total = day.attended + day.missed;
                    return (
                      <div key={day.day}>
                        <span>{weekdayNames[day.day]}</span>
                        <b>
                          {total
                            ? `${Math.round((day.attended / total) * 100)}%`
                            : "—"}
                        </b>
                        <small>
                          {day.missed} пропусков из {total}
                        </small>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            <section className="panel">
              <h2>Проблемные временные окна</h2>
              {data.slots.length === 0 ? (
                <p className="hint">Нет посещений за период.</p>
              ) : (
                <div className="group-stats">
                  {data.slots.map((slot) => {
                    const total = slot.attended + slot.missed;
                    return (
                      <div key={slot.time}>
                        <span>{slot.time}</span>
                        <b>
                          {total
                            ? `${Math.round((slot.attended / total) * 100)}%`
                            : "—"}
                        </b>
                        <small>
                          {slot.missed} пропусков из {total}
                        </small>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </section>
        </>
      )}
    </>
  );
}
