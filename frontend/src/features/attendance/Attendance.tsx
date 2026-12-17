import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Link, useSearchParams } from "react-router";
import { attendanceApi, type AttendanceRecord } from "./model";
import { Heading } from "../../components/Heading";

const FilterSchema = z.object({ search: z.string(), from: z.string(), to: z.string() }).refine((value) => !value.from || !value.to || value.from <= value.to, { path: ["to"], message: "Дата окончания должна быть не раньше даты начала" });
type Filters = z.infer<typeof FilterSchema>;
const iso = (day: Date) => `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,"0")}-${String(day.getDate()).padStart(2,"0")}`;
const weekNames = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function Attendance() {
  const [params, setParams] = useSearchParams();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [onlyMissed, setOnlyMissed] = useState(false);
  const groupsQuery = useQuery({ queryKey: ["groups"], queryFn: ({ signal }) => attendanceApi.groups(signal), staleTime: 30_000 });
  const groups = groupsQuery.data ?? [];
  const groupId = params.get("group") ?? "";
  const group = groups.find((item) => item.id === groupId) ?? groups[0];
  useEffect(() => {
    if (group && params.get("group") !== group.id) setParams({ group: group.id }, { replace: true });
  }, [group, params, setParams]);
  const { register, watch, setValue, formState: { errors } } = useForm<Filters>({ resolver: zodResolver(FilterSchema), mode: "onChange", defaultValues: { search: "", from: "", to: "" } });
  const { search, from, to } = watch();
  const studentsQuery = useQuery({ queryKey: ["students", group?.id], queryFn: ({ signal }) => attendanceApi.students(group!.id, signal), enabled: Boolean(group?.id), staleTime: 30_000 });
  const recordsQuery = useQuery({ queryKey: ["attendance", group?.id, from, to], queryFn: ({ signal }) => attendanceApi.records({ groupId: group!.id, from: from || undefined, to: to || undefined }, signal), enabled: Boolean(group?.id) && !errors.to, staleTime: 30_000 });
  const students = studentsQuery.data ?? [];
  const records = recordsQuery.data ?? [];
  const visible = useMemo(() => students.filter((student) => student.fullName.toLocaleLowerCase("ru").includes(search.trim().toLocaleLowerCase("ru"))), [students, search]);
  const attendanceError = groupsQuery.error ?? studentsQuery.error ?? recordsQuery.error;
  const isLoading = groupsQuery.isLoading || Boolean(group?.id && (studentsQuery.isLoading || recordsQuery.isLoading));
  const periodError = errors.from?.message ?? errors.to?.message;

  const firstDate = from ? new Date(`${from}T00:00:00`) : (records.length ? new Date(`${records[0].date}T00:00:00`) : new Date());
  const [month, setMonth] = useState(() => new Date(firstDate.getFullYear(), firstDate.getMonth(), 1));
  useEffect(() => {
    if (!from) return;
    const date = new Date(`${from}T00:00:00`);
    if (!Number.isNaN(date.getTime())) setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setSelectedDay(null);
  }, [from]);
  const days = useMemo(() => {
    const offset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))] as Array<Date | null>;
  }, [month]);
  const inPeriod = (record: AttendanceRecord) => (!from || record.date >= from) && (!to || record.date <= to);
  const dayRecords = selectedDay ? records.filter((record) => record.date === selectedDay && inPeriod(record)) : [];
  const detail = onlyMissed ? dayRecords.filter((record) => record.status !== "present") : dayRecords;
  const refresh = () => Promise.all([groupsQuery.refetch(), studentsQuery.refetch(), recordsQuery.refetch()]);

  return <>
    <Heading title="Журнал посещаемости" description="Посещаемость студентов по группам и выбранному периоду." />
    <section className="panel attendance-panel">
      <div className="attendance-toolbar">
        <label className="field"><span className="field-label">Группа</span><select className="text-input" value={group?.id ?? ""} onChange={(event) => { setParams(event.target.value ? { group: event.target.value } : {}); setSelectedDay(null); }}><option value="">Выберите группу</option>{groups.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="field search-field"><span className="field-label">Поиск по ФИО</span><input className="text-input" placeholder="Например, Иванов" {...register("search")} /></label>
        <label className="field"><span className="field-label">Период с</span><input type="date" className="text-input" {...register("from")} /></label>
        <label className="field"><span className="field-label">Период по</span><input type="date" className="text-input" {...register("to")} /></label>
        <button className="secondary-button" type="button" disabled={groupsQuery.isFetching || studentsQuery.isFetching || recordsQuery.isFetching} onClick={() => void refresh()}>{groupsQuery.isFetching || studentsQuery.isFetching || recordsQuery.isFetching ? "Обновление…" : "Обновить"}</button>
      </div>
      {periodError && <p className="field-error">{periodError}</p>}
      {groupsQuery.isLoading && <p className="hint">Загрузка групп…</p>}
      {attendanceError && <section className="error-box" role="alert"><p>{attendanceError.message}</p><button className="text-action" type="button" disabled={groupsQuery.isFetching || studentsQuery.isFetching || recordsQuery.isFetching} onClick={() => void refresh()}>Повторить</button></section>}
      {!groupsQuery.isLoading && !attendanceError && groups.length === 0 && <p className="hint">Группы не найдены. Данные появятся после добавления группы на сервере.</p>}
      {group && !periodError && (!attendanceError || (studentsQuery.data !== undefined && recordsQuery.data !== undefined)) && <>
        {isLoading ? <p className="hint">Загрузка журнала…</p> : <div className="table-wrap"><table className="attendance-table"><thead><tr><th>ФИО</th><th>Пропуски</th><th>По уважительной причине</th><th>% посещаемости</th></tr></thead><tbody>
          {visible.map((student) => {
            const own = records.filter((record) => record.studentId === student.id && inPeriod(record));
            const missed = own.filter((record) => record.status !== "present").length;
            const excused = own.filter((record) => record.status === "excused" || record.status === "sick").length;
            return <tr key={student.id}><td><Link className="student-link" to={`/student/${student.id}`} title={student.fullName}>{student.fullName}</Link></td><td>{missed}</td><td>{excused}</td><td>{own.length ? `${Math.round((1 - missed / own.length) * 100)}%` : "—"}</td></tr>;
          })}
          {visible.length === 0 && <tr><td colSpan={4} className="hint">Студенты не найдены по заданному поиску.</td></tr>}
        </tbody></table></div>}
      </>}
    </section>
    <section className="panel calendar-panel">
      <div className="calendar-header"><div><h2>Календарь посещаемости</h2><p className="hint">{from || "Без начала"} — {to || "Без окончания"}</p></div><div className="calendar-nav"><button className="icon-button" type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button><strong>{new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(month)}</strong><button className="icon-button" type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button></div></div>
      {group && periodError && <p className="hint">Исправьте период, чтобы показать календарь.</p>}
      {group && !periodError && recordsQuery.isError && recordsQuery.data === undefined && <p className="hint">Календарь не загружен. Повторите запрос посещаемости.</p>}
      {group && !periodError && (!recordsQuery.isError || recordsQuery.data !== undefined) && <><div className="calendar-grid">{weekNames.map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}{days.map((day, index) => {
        if (!day) return <div className="calendar-cell calendar-empty" key={`empty-${index}`} />;
        const date = iso(day); const lessons = records.filter((record) => record.date === date && inPeriod(record)); const missed = lessons.filter((record) => record.status !== "present").length;
        const state = !lessons.length ? "none" : missed === 0 ? "good" : missed === lessons.length ? "bad" : "partial";
        return <button className={`calendar-cell calendar-${state}${selectedDay === date ? " calendar-selected" : ""}`} type="button" key={date} onClick={() => setSelectedDay(date)}><span>{day.getDate()}</span>{lessons.length > 0 && <b>{missed}/{lessons.length}</b>}</button>;
      })}</div><div className="calendar-legend"><span><i className="legend-dot good" />Все посещено</span><span><i className="legend-dot partial" />Есть пропуски</span><span><i className="legend-dot bad" />Все пары пропущены</span></div></>}
    </section>
    {selectedDay && <div className="day-modal-backdrop" onClick={() => setSelectedDay(null)}><section className="panel day-details day-modal" role="dialog" aria-modal="true" aria-labelledby="day-modal-title" onClick={(event) => event.stopPropagation()}><div className="day-details-header"><h2 id="day-modal-title">Пары за {selectedDay}</h2><button className="icon-button day-modal-close" type="button" aria-label="Закрыть" onClick={() => setSelectedDay(null)}>×</button><label className="checkbox-label"><input type="checkbox" checked={onlyMissed} onChange={(event) => setOnlyMissed(event.target.checked)} /> Только пропущенные</label></div>{detail.length === 0 ? <p className="hint">Нет записей за выбранный день.</p> : <div className="lesson-list">{detail.map((record) => <div className="lesson-row" key={record.id}><strong>{record.time}</strong><span><b>{record.subject}</b><small>{record.teacher}{record.room ? ` · ауд. ${record.room}` : ""}</small></span><em className={`status-${record.status}`}>{record.status === "present" ? "Посещено" : record.status === "excused" ? "Уважительная причина" : record.status === "sick" ? "Болезнь" : "Неуважительная причина"}</em></div>)}</div>}</section></div>}
  </>;
}
