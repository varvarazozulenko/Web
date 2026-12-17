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
    status: z.enum(["all", "submitted", "pending", "overdue"]),
    from: z.string(),
    to: z.string(),
  })
  .refine(
    (filters) => !filters.from || !filters.to || filters.from <= filters.to,
    {
      path: ["to"],
      message: "Дата окончания должна быть не раньше даты начала",
    },
  );
type Filters = z.infer<typeof FilterSchema>;

export function Performance() {
  const groupsQuery = useQuery({
    queryKey: ["groups"],
    queryFn: ({ signal }) => attendanceApi.groups(signal),
    staleTime: 30_000,
  });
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
      status: "all",
      from: "",
      to: "",
    },
  });
  const { groupId, studentId, status, from, to } = watch();
  const studentsQuery = useQuery({
    queryKey: ["students", groupId],
    queryFn: async ({ signal }) =>
      groupId === "all"
        ? (
            await Promise.all(
              (groupsQuery.data ?? []).map((group) =>
                attendanceApi.students(group.id, signal),
              ),
            )
          ).flat()
        : attendanceApi.students(groupId, signal),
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
    queryKey: ["performance", groupId, studentId, status, from, to],
    queryFn: ({ signal }) =>
      analyticsApi.performance(
        { groupId, studentId, status, from, to },
        signal,
      ),
    enabled: groupsQuery.isSuccess && !errors.to,
    staleTime: 30_000,
  });
  const error = groupsQuery.error ?? studentsQuery.error ?? query.error;
  const refresh = () =>
    Promise.all([
      groupsQuery.refetch(),
      studentsQuery.refetch(),
      query.refetch(),
    ]);
  const rows = query.data ?? [];
  return (
    <>
      <Heading
        title="Успеваемость"
        description="Контрольные точки, дедлайны и текущие баллы."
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
          <span className="field-label">Статус</span>
          <select className="text-input" {...register("status")}>
            <option value="all">Все статусы</option>
            <option value="submitted">Сдано</option>
            <option value="pending">Ожидает сдачи</option>
            <option value="overdue">Просрочено</option>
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
            type="button"
            disabled={query.isFetching}
            onClick={() => void refresh()}
          >
            Повторить
          </button>
        </section>
      )}
      {!query.data &&
        !error &&
        (groupsQuery.isLoading ||
          studentsQuery.isLoading ||
          query.isLoading) && (
          <section className="panel">
            <p className="hint">Загрузка успеваемости…</p>
          </section>
        )}
      {!errors.to && query.data && (
        <section className="panel table-wrap">
          <table className="attendance-table performance-table">
            <thead>
              <tr>
                <th>Дисциплина</th>
                <th>Тип</th>
                <th>Дедлайн</th>
                <th>Баллы</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td title={item.subject}>{item.subject}</td>
                  <td title={item.type}>{item.type}</td>
                  <td>{item.deadline}</td>
                  <td>
                    {item.score === null ? (
                      "—"
                    ) : (
                      <>
                        <span>
                          {item.score} / {item.maxScore}
                        </span>
                        <progress
                          aria-label={`Результат ${item.score} из ${item.maxScore}`}
                          max={item.maxScore}
                          value={item.score}
                        />
                      </>
                    )}
                  </td>
                  <td>
                    <span
                      className={`performance-status status-${item.status}`}
                    >
                      {item.status === "submitted"
                        ? "Сдано"
                        : item.status === "pending"
                          ? "Ожидает сдачи"
                          : "Просрочено"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="hint">
              Контрольные точки не найдены для выбранных фильтров.
            </p>
          )}
        </section>
      )}
    </>
  );
}
