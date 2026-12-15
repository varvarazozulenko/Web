import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router";
import { api, groups, records, type Student } from "./model";
import { PageHeading } from "../../components/PageHeading";
const monthNames = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];
const weekNames = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const iso = (d: Date) => d.toISOString().slice(0, 10);
export function AttendancePage() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [onlyMissed, setOnlyMissed] = useState(false);
  const selected = params.get("group") || groups[0].name;
  const group = groups.find((g) => g.name === selected) || groups[0];
  const { register, watch } = useForm({
    defaultValues: { search: "", from: "2026-12-01", to: "2026-12-31" },
  });
  const { search, from, to } = watch();
  useEffect(() => {
    if (from) {
      const date = new Date(`${from}T00:00:00`);
      if (!Number.isNaN(date.getTime()))
        setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
      setSelectedDay(null);
    }
  }, [from]);
  useEffect(() => {
    setLoading(true);
    api
      .students(group.id)
      .then(setItems)
      .finally(() => setLoading(false));
  }, [group.id]);
  const inPeriod = (date: string) =>
    (!from || date >= from) && (!to || date <= to);
  const periodRecords = useMemo(
    () =>
      records.filter(
        (r) => inPeriod(r.date) && items.some((s) => s.id === r.studentId),
      ),
    [from, to, items],
  );
  const visible = useMemo(
    () =>
      items.filter((s) =>
        s.fullName.toLowerCase().includes(search.toLowerCase()),
      ),
    [items, search],
  );
  const days = useMemo(() => {
    const y = month.getFullYear(),
      m = month.getMonth(),
      offset = (new Date(y, m, 1).getDay() + 6) % 7,
      count = new Date(y, m + 1, 0).getDate();
    return [
      ...Array(offset).fill(null),
      ...Array.from({ length: count }, (_, i) => new Date(y, m, i + 1)),
    ];
  }, [month]);
  const dayRecords = selectedDay
    ? periodRecords.filter((r) => r.date === selectedDay)
    : [];
  const detail = onlyMissed
    ? dayRecords.filter((r) => r.status !== "present")
    : dayRecords;
  const shift = (n: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  return (
    <>
      <PageHeading
        title="Журнал посещаемости"
        description="Контроль посещаемости студентов по учебным группам."
      />
      <section className="panel attendance-panel">
        <div className="attendance-toolbar">
          <div className="field">
            <label className="field-label" htmlFor="group">
              Группа
            </label>
            <div className="select-wrap">
              <select
                id="group"
                value={group.name}
                onChange={(e) => setParams({ group: e.target.value })}
              >
                {groups.map((g) => (
                  <option key={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field search-field">
            <label className="field-label" htmlFor="student-search">
              Поиск по ФИО
            </label>
            <input
              id="student-search"
              className="text-input"
              placeholder="Например, Иванов"
              {...register("search")}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="from">
              Период с
            </label>
            <input
              id="from"
              type="date"
              className="text-input"
              {...register("from")}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="to">
              Период по
            </label>
            <input
              id="to"
              type="date"
              className="text-input"
              {...register("to")}
            />
          </div>
        </div>
        {loading ? (
          <p className="hint">Загрузка журнала…</p>
        ) : (
          <div className="table-wrap">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>ФИО</th>
                  <th>Пропуски</th>
                  <th>По уваж. причине</th>
                  <th>% посещаемости</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((s) => {
                  const rs = periodRecords.filter((r) => r.studentId === s.id),
                    missed = rs.filter((r) => r.status !== "present").length,
                    excused = rs.filter(
                      (r) => r.status === "excused" || r.status === "sick",
                    ).length,
                    total = rs.length;
                  return (
                    <tr key={s.id}>
                      <td>
                        <Link className="student-link" to={`/student/${s.id}`}>
                          {s.fullName}
                        </Link>
                      </td>
                      <td>{missed}</td>
                      <td>{excused}</td>
                      <td>
                        {total ? Math.round((1 - missed / total) * 100) : "—"}
                        {total ? "%" : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="panel calendar-panel">
        <div className="calendar-header">
          <div>
            <h2>Календарь посещаемости</h2>
            <p className="hint">
              Показывается период: {from || "без начала"} — {to || "без конца"}
            </p>
          </div>
          <div className="calendar-nav">
            <button className="icon-button" onClick={() => shift(-1)}>
              ‹
            </button>
            <strong>
              {monthNames[month.getMonth()]} {month.getFullYear()}
            </strong>
            <button className="icon-button" onClick={() => shift(1)}>
              ›
            </button>
          </div>
        </div>
        <div className="calendar-grid">
          {weekNames.map((d) => (
            <div className="calendar-weekday" key={d}>
              {d}
            </div>
          ))}
          {days.map((day, i) => {
            if (!day)
              return <div className="calendar-cell calendar-empty" key={i} />;
            const date = iso(day),
              rs = periodRecords.filter((r) => r.date === date),
              missed = rs.filter((r) => r.status !== "present").length,
              total = rs.length,
              state =
                total === 0
                  ? "none"
                  : missed === 0
                    ? "good"
                    : missed === total
                      ? "bad"
                      : "partial";
            return (
              <button
                key={date}
                className={`calendar-cell calendar-${state}${selectedDay === date ? " calendar-selected" : ""}`}
                onClick={() => setSelectedDay(date)}
              >
                <span>{day.getDate()}</span>
                {total > 0 && (
                  <b>
                    {missed}/{total}
                  </b>
                )}
              </button>
            );
          })}
        </div>
        <div className="calendar-legend">
          <span>
            <i className="legend-dot good" /> Всё посещено
          </span>
          <span>
            <i className="legend-dot partial" /> Есть пропуски
          </span>
          <span>
            <i className="legend-dot bad" /> Все пары пропущены
          </span>
        </div>
      </section>
      {selectedDay && (
        <div
          className="day-modal-backdrop"
          onClick={() => setSelectedDay(null)}
        >
          <section
            className="panel day-details day-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="day-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="day-details-header">
              <h2 id="day-modal-title">Пары за {selectedDay}</h2>
              <button
                className="icon-button day-modal-close"
                type="button"
                aria-label="Закрыть"
                onClick={() => setSelectedDay(null)}
              >
                ×
              </button>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={onlyMissed}
                  onChange={(e) => setOnlyMissed(e.target.checked)}
                />{" "}
                Только пропущенные
              </label>
            </div>
            {detail.length === 0 ? (
              <p className="hint">Нет занятий по выбранному фильтру.</p>
            ) : (
              <div className="lesson-list">
                {detail.map((r) => (
                  <div className="lesson-row" key={r.id}>
                    <strong>{r.time}</strong>
                    <span>
                      <b>{r.subject}</b>
                      <small>
                        {r.teacher} · ауд. {r.room}
                      </small>
                    </span>
                    <em className={`status-${r.status}`}>
                      {r.status === "present"
                        ? "Посещено"
                        : r.status === "excused"
                          ? "Уважительная причина"
                          : r.status === "sick"
                            ? "Болезнь"
                            : "Неуважительная причина"}
                    </em>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
