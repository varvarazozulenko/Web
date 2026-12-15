import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { groups, students } from "../attendance/model";
import { analyticsApi } from "./api";
import { Heading } from "../../components/Heading";
const FilterSchema = z.object({ groupId: z.string(), studentId: z.string() });
export function Statistics() {
  const { register, watch } = useForm({
    resolver: zodResolver(FilterSchema),
    defaultValues: { groupId: "all", studentId: "all" },
  });
  const { groupId, studentId } = watch();
  const members =
    groupId === "all"
      ? students
      : students.filter((s) => s.groupId === groupId);
  const q = useQuery({
    queryKey: ["analytics", groupId, studentId],
    queryFn: () => analyticsApi.stats(groupId, studentId),
    staleTime: 30000,
  });
  const d = q.data;
  return (
    <>
      <Heading
        title="????????"
        description="???????????, ?????????? ?????????????? ? ???????? ???????????? ????."
      />
      <section className="panel analytics-toolbar">
        <label className="field">
          <span className="field-label">??????</span>
          <select className="text-input" {...register("groupId")}>
            <option value="all">??? ??????</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">???????</span>
          <select className="text-input" {...register("studentId")}>
            <option value="all">??? ???????????</option>
            {members.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
        </label>
        <button
          className="secondary-button"
          disabled={q.isFetching}
          onClick={() => q.refetch()}
        >
          {q.isFetching ? "?????????" : "???????????"}
        </button>
        {q.dataUpdatedAt > 0 && (
          <span className="hint">
            ???????????? {new Date(q.dataUpdatedAt).toLocaleTimeString("ru-RU")}
          </span>
        )}
      </section>
      {q.isLoading && (
        <section className="panel">
          <p className="hint">????????? ????????????</p>
        </section>
      )}
      {q.isError && (
        <section className="panel error-box">
          <p>{q.error.message}</p>
          <button className="text-action" onClick={() => q.refetch()}>
            ????????????
          </button>
        </section>
      )}
      {d && d.students.length === 0 && (
        <section className="panel">
          <p className="hint">?????? ???.</p>
        </section>
      )}
      {d && d.students.length > 0 && (
        <>
          <section className="analytics-grid">
            {[
              ["????????????", d.students.length],
              ["????????????", d.students.reduce((n, s) => n + s.missed, 0)],
              [
                "??????? ????",
                `${Math.round(d.students.reduce((n, s) => n + (1 - s.missed / s.totalLessons) * 100, 0) / d.students.length)}%`,
              ],
            ].map(([l, v]) => (
              <div className="panel analytics-stat" key={String(l)}>
                <span>{l}</span>
                <strong>{v}</strong>
              </div>
            ))}
          </section>
          <section className="analytics-columns">
            <section className="panel">
              <h2>?????????? ???????????</h2>
              <div className="bar-chart">
                {d.weekly.map((x) => (
                  <div className="bar-item" key={x.week}>
                    <div className="bar-track">
                      <i
                        style={{
                          height: `${(x.attended / (x.attended + x.missed)) * 100}%`,
                        }}
                      />
                    </div>
                    <b>
                      {x.attended}/{x.attended + x.missed}
                    </b>
                    <small>{x.week}</small>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel">
              <h2>?? ???????</h2>
              <div className="group-stats">
                {d.byGroup.map((x) => (
                  <div key={x.name}>
                    <span>{x.name}</span>
                    <b>{x.rate}%</b>
                    <small>
                      {x.students} ????. ? {x.missed} ????.
                    </small>
                  </div>
                ))}
              </div>
            </section>
          </section>
          <section className="analytics-columns">
            <section className="panel">
              <h2>?? ???? ??????</h2>
              <div className="group-stats">
                {d.weekdays.map((x) => (
                  <div key={x.day}>
                    <span>{x.day}</span>
                    <b>
                      {Math.round((x.attended / (x.attended + x.missed)) * 100)}
                      %
                    </b>
                    <small>{x.missed} ????????????</small>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel">
              <h2>???????? ???????????? ????</h2>
              <div className="group-stats">
                {d.slots.map((x) => (
                  <div key={x.time}>
                    <span>{x.time}</span>
                    <b>{Math.round((1 - x.missed / x.total) * 100)}%</b>
                    <small>
                      {x.missed} ???????????? ?? {x.total}
                    </small>
                  </div>
                ))}
              </div>
            </section>
          </section>
        </>
      )}
    </>
  );
}
