import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heading } from "../../components/Heading";
import { QueryNotice } from "../../components/QueryNotice";
import { attendanceApi } from "../attendance/model";
import { observationsApi } from "./api";

const dayFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeZone: "UTC" });

export function Observations() {
  const [selectedGroupId, setGroupId] = useState("");
  const [inputError, setInputError] = useState("");
  const queryClient = useQueryClient();
  const groups = useQuery({ queryKey: ["groups"], queryFn: ({ signal }) => attendanceApi.groups(signal) });
  const categories = useQuery({ queryKey: ["observation-categories"], queryFn: ({ signal }) => observationsApi.categories(signal), retry: false });
  const groupId = groups.data?.find(({ id }) => id === selectedGroupId)?.id ?? "";
  const history = useQuery({
    queryKey: ["observations", groupId],
    queryFn: ({ signal }) => observationsApi.list(groupId, signal),
    enabled: Boolean(groupId),
    retry: false,
  });
  const create = useMutation({
    mutationFn: observationsApi.create,
    onSuccess: (record) => queryClient.invalidateQueries({ queryKey: ["observations", record.group_id] }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupId || create.isPending) return;
    setInputError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const subject = String(data.get("subject") ?? "").trim();
    if (!subject) {
      create.reset();
      setInputError("Введите дисциплину.");
      return;
    }

    create.mutate({
      group_id: groupId,
      lesson_date: String(data.get("lesson_date") ?? ""),
      category_id: String(data.get("category_id") ?? ""),
      subject,
      comment: String(data.get("comment") ?? "").trim() || null,
    }, { onSuccess: () => form.reset() });
  }

  const formError = groups.error ?? categories.error;
  const categoryNames = new Map(categories.data?.map(({ id, name }) => [id, name]));

  return (
    <>
      <Heading title="Наблюдения преподавателей" />
      <div className="feature-stack">
        <section className="panel feature-stack">
          <label className="field">
            <span className="field-label">Группа</span>
            <select className="text-input" value={groupId} disabled={create.isPending || !groups.data?.length} onChange={(event) => {
              setGroupId(event.target.value);
              setInputError("");
              create.reset();
            }}>
              <option value="">Выберите группу</option>
              {groups.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <QueryNotice loading={groups.isLoading || categories.isLoading} error={formError} retry={() => void Promise.all([groups.refetch(), categories.refetch()])} />
          {groups.isSuccess && !groups.data.length && <p className="hint">Групп пока нет.</p>}
          {categories.isSuccess && !categories.data.length && <p className="hint">Категории наблюдений пока не настроены.</p>}
          {groupId && Boolean(categories.data?.length) && (
            <form className="feature-form" key={groupId} onSubmit={submit} onChange={() => {
              setInputError("");
              create.reset();
            }} aria-busy={create.isPending}>
              <div className="feature-controls">
                <label className="field">
                  <span className="field-label">Дата занятия</span>
                  <input className="text-input" type="date" name="lesson_date" required disabled={create.isPending} />
                </label>
                <label className="field">
                  <span className="field-label">Дисциплина</span>
                  <input className="text-input" name="subject" required disabled={create.isPending} />
                </label>
              </div>
              <label className="field">
                <span className="field-label">Категория</span>
                <select className="text-input" name="category_id" defaultValue="" required disabled={create.isPending}>
                  <option value="" disabled>Выберите категорию</option>
                  {categories.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Комментарий</span>
                <textarea className="text-input" name="comment" rows={3} disabled={create.isPending} />
              </label>
              <div>
                <button className="primary-button" type="submit" disabled={create.isPending}>
                  {create.isPending ? "Сохраняем…" : "Сохранить наблюдение"}
                </button>
              </div>
              {(inputError || create.error) && <p className="error-box" role="alert">{inputError || create.error?.message}</p>}
              {create.isSuccess && <p className="feature-status" role="status">Наблюдение сохранено.</p>}
            </form>
          )}
        </section>
        {groupId && (
          <section className="panel feature-stack">
            <h2>История наблюдений</h2>
            <QueryNotice loading={history.isLoading} error={history.error} retry={() => void history.refetch()} />
            {history.isSuccess && !history.data.length && <p className="hint">У этой группы пока нет наблюдений.</p>}
            {Boolean(history.data?.length) && (
              <ul className="feature-list">
                {history.data?.map((record) => (
                  <li key={record.id}>
                    <small className="hint"><time dateTime={record.lesson_date}>{dayFormat.format(new Date(record.lesson_date))}</time></small>
                    <strong>{record.subject}</strong>
                    <span>{categoryNames.get(record.category_id) ?? record.category_id}</span>
                    {record.comment && <p>{record.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}
