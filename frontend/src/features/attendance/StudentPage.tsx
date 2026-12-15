import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api, type AttendanceRecord, type Student } from "./model";
import { PageHeading } from "../../components/PageHeading";
export function StudentPage() {
  const { studentId = "" } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student>();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  useEffect(() => {
    api.student(studentId).then(setStudent);
    api.attendance(studentId).then(setRecords);
  }, [studentId]);
  if (!student) return <p>Загрузка карточки…</p>;
  return (
    <>
      <PageHeading
        title={student.fullName}
        description={`Группа ${student.groupId === "it-924-1" ? "ИТ-9.24.1" : student.groupId === "it-924-2" ? "ИТ-9.24.2" : "ПИ-9.24.1"}`}
      />
      <button className="secondary-button" onClick={() => navigate(-1)}>
        ← Назад
      </button>
      <div className="student-grid">
        <section className="panel student-summary">
          <div className="avatar">
            {student.fullName
              .split(" ")
              .map((x) => x[0])
              .join("")
              .slice(0, 2)}
          </div>
          <h2>Посещаемость</h2>
          <dl>
            <dt>Всего пар</dt>
            <dd>{student.totalLessons}</dd>
            <dt>Пропущено</dt>
            <dd>{student.missed}</dd>
            <dt>Процент</dt>
            <dd>
              {Math.round((1 - student.missed / student.totalLessons) * 100)}%
            </dd>
          </dl>
        </section>
        <section className="panel">
          <h2>История пропусков</h2>
          {records.filter((r) => r.status !== "present").length === 0 ? (
            <p className="hint">Пропусков нет</p>
          ) : (
            <ul className="absence-list">
              {records
                .filter((r) => r.status !== "present")
                .map((r) => (
                  <li key={r.id}>
                    <strong>{r.date}</strong>
                    <span>
                      {r.subject} ·{" "}
                      {r.status === "excused"
                        ? "уважительная причина"
                        : r.status === "sick"
                          ? "болезнь"
                          : "неуважительная причина"}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
      <Link
        className="text-action"
        to={`/attendance?group=${encodeURIComponent(student.groupId === "it-924-1" ? "ИТ-9.24.1" : student.groupId === "it-924-2" ? "ИТ-9.24.2" : "ПИ-9.24.1")}`}
      >
        Вернуться к журналу
      </Link>
    </>
  );
}
