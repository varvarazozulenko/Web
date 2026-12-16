import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { attendanceApi } from "./model";
import { Heading } from "../../components/Heading";

export function Student() {
  const { studentId = "" } = useParams();
  const navigate = useNavigate();
  const studentQuery = useQuery({
    queryKey: ["student", studentId],
    queryFn: ({ signal }) => attendanceApi.student(studentId, signal),
    enabled: Boolean(studentId),
  });
  const recordsQuery = useQuery({
    queryKey: ["student-attendance", studentId],
    queryFn: ({ signal }) => attendanceApi.records({ studentId }, signal),
    enabled: Boolean(studentId),
  });
  const student = studentQuery.data;
  const records = recordsQuery.data ?? [];
  const groupQuery = useQuery({
    queryKey: ["groups"],
    queryFn: ({ signal }) => attendanceApi.groups(signal),
    staleTime: 30_000,
  });
  const error = studentQuery.error ?? recordsQuery.error ?? groupQuery.error;
  if (error && !student)
    return (
      <>
        <Heading title="Карточка студента" />
        <section className="panel error-box" role="alert">
          <p>{error.message}</p>
          <button
            type="button"
            className="text-action"
            onClick={() =>
              void Promise.all([studentQuery.refetch(), recordsQuery.refetch()])
            }
          >
            Повторить
          </button>
        </section>
      </>
    );
  if (studentQuery.isLoading || recordsQuery.isLoading)
    return (
      <section className="panel">
        <p className="hint">Загрузка карточки студента…</p>
      </section>
    );
  if (!student)
    return (
      <>
        <Heading title="Студент не найден" />
        <button
          className="secondary-button"
          type="button"
          onClick={() => navigate(-1)}
        >
          ← Назад
        </button>
      </>
    );
  const missed = records.filter((record) => record.status !== "present");
  const groupName =
    groupQuery.data?.find((group) => group.id === student.groupId)?.name ??
    "Группа не указана";
  const attendance = records.length
    ? Math.round(((records.length - missed.length) / records.length) * 100)
    : null;
  return (
    <>
      <Heading title={student.fullName} description={`Группа ${groupName}`} />
      {error && (
        <section className="error-box" role="alert">
          <p>{error.message}</p>
          <button
            type="button"
            className="text-action"
            onClick={() =>
              void Promise.all([
                studentQuery.refetch(),
                recordsQuery.refetch(),
                groupQuery.refetch(),
              ])
            }
          >
            Повторить
          </button>
        </section>
      )}
      <button
        className="secondary-button"
        type="button"
        onClick={() => navigate(-1)}
      >
        ← Назад
      </button>
      <div className="student-grid">
        <section className="panel student-summary">
          <div className="avatar">
            {student.fullName
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)}
          </div>
          <h2>Посещаемость</h2>
          <dl>
            <dt>Всего пар</dt>
            <dd>{records.length}</dd>
            <dt>Пропущено</dt>
            <dd>{missed.length}</dd>
            <dt>Посещаемость</dt>
            <dd>{attendance === null ? "—" : `${attendance}%`}</dd>
          </dl>
        </section>
        <section className="panel">
          <h2>История пропусков</h2>
          {missed.length === 0 ? (
            <p className="hint">Пропусков за выбранный период нет.</p>
          ) : (
            <ul className="absence-list">
              {missed.map((record) => (
                <li key={record.id}>
                  <strong>{record.date}</strong>
                  <span>
                    {record.subject} ·{" "}
                    {record.status === "excused"
                      ? "Уважительная причина"
                      : record.status === "sick"
                        ? "Болезнь"
                        : "Неуважительная причина"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
