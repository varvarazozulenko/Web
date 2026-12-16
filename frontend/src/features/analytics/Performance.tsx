import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { analyticsApi, type Performance as PerformanceItem } from "./api";
import { Heading } from "../../components/Heading";
export function Performance() {
  const { register, watch } = useForm({ defaultValues: { status: "all" } });
  const status = watch("status");
  const query = useQuery({
    queryKey: ["performance"],
    queryFn: analyticsApi.performance,
    staleTime: 30_000,
  });
  const rows = (query.data || []).filter(
    (item) => status === "all" || item.status === status,
  );
  return (
    <>
      <Heading
        title="Успеваемость"
        description="Контрольные точки, дедлайны и текущие баллы."
      />
      <section className="panel analytics-toolbar">
        <label className="field">
          <span className="field-label">Статус</span>
          <select className="text-input" {...register("status")}>
            <option value="all">Все</option>
            <option value="submitted">Сдано</option>
            <option value="pending">Ожидает сдачи</option>
            <option value="overdue">Просрочено</option>
          </select>
        </label>
        <button
          className="secondary-button"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          Обновить
        </button>
      </section>
      {query.isLoading && (
        <section className="panel">
          <p className="hint">Загрузка успеваемости…</p>
        </section>
      )}
      {query.isError && (
        <section className="panel error-box">
          <p>{query.error.message}</p>
          <button className="text-action" onClick={() => query.refetch()}>
            Повторить
          </button>
        </section>
      )}
      {!query.isLoading && !query.isError && (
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
              {rows.map((item: PerformanceItem) => (
                <tr key={item.id}>
                  <td title={item.subject}>{item.subject}</td>
                  <td>{item.type}</td>
                  <td>{item.deadline}</td>
                  <td>
                    {item.score === null
                      ? "—"
                      : `${item.score} / ${item.maxScore}`}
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
            <p className="hint">Нет работ с выбранным статусом.</p>
          )}
        </section>
      )}
    </>
  );
}
