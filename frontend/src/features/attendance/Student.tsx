import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api, type AttendanceRecord, type Student } from "./model";
import { Heading } from "../../components/Heading";
export function Student() {
  const { studentId = "" } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student>();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  useEffect(() => {
    api.student(studentId).then(setStudent);
    api.attendance(studentId).then(setRecords);
  }, [studentId]);
  if (!student) return <p>Р—Р°РіСЂСѓР·РєР° РєР°СЂС‚РѕС‡РєРёвЂ¦</p>;
  return (
    <>
      <Heading
        title={student.fullName}
        description={`Р“СЂСѓРїРїР° ${student.groupId === "it-924-1" ? "РРў-9.24.1" : student.groupId === "it-924-2" ? "РРў-9.24.2" : "РџР-9.24.1"}`}
      />
      <button className="secondary-button" onClick={() => navigate(-1)}>
        в†ђ РќР°Р·Р°Рґ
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
          <h2>РџРѕСЃРµС‰Р°РµРјРѕСЃС‚СЊ</h2>
          <dl>
            <dt>Р’СЃРµРіРѕ РїР°СЂ</dt>
            <dd>{student.totalLessons}</dd>
            <dt>РџСЂРѕРїСѓС‰РµРЅРѕ</dt>
            <dd>{student.missed}</dd>
            <dt>РџСЂРѕС†РµРЅС‚</dt>
            <dd>
              {Math.round((1 - student.missed / student.totalLessons) * 100)}%
            </dd>
          </dl>
        </section>
        <section className="panel">
          <h2>РСЃС‚РѕСЂРёСЏ РїСЂРѕРїСѓСЃРєРѕРІ</h2>
          {records.filter((r) => r.status !== "present").length === 0 ? (
            <p className="hint">РџСЂРѕРїСѓСЃРєРѕРІ РЅРµС‚</p>
          ) : (
            <ul className="absence-list">
              {records
                .filter((r) => r.status !== "present")
                .map((r) => (
                  <li key={r.id}>
                    <strong>{r.date}</strong>
                    <span>
                      {r.subject} В·{" "}
                      {r.status === "excused"
                        ? "СѓРІР°Р¶РёС‚РµР»СЊРЅР°СЏ РїСЂРёС‡РёРЅР°"
                        : r.status === "sick"
                          ? "Р±РѕР»РµР·РЅСЊ"
                          : "РЅРµСѓРІР°Р¶РёС‚РµР»СЊРЅР°СЏ РїСЂРёС‡РёРЅР°"}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
      <Link
        className="text-action"
        to={`/attendance?group=${encodeURIComponent(student.groupId === "it-924-1" ? "РРў-9.24.1" : student.groupId === "it-924-2" ? "РРў-9.24.2" : "РџР-9.24.1")}`}
      >
        Р’РµСЂРЅСѓС‚СЊСЃСЏ Рє Р¶СѓСЂРЅР°Р»Сѓ
      </Link>
    </>
  );
}

