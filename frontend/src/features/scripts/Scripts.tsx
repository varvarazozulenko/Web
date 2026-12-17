import { ArrowRight, Play } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useOutletContext } from "react-router";
import { workloadPath } from "../../app/routes";
import { DownloadResult } from "../../components/DownloadResult";
import { FileField } from "../../components/FileField";
import { Heading } from "../../components/Heading";
import { QueryNotice } from "../../components/QueryNotice";
import type { User } from "../auth/api";
import { ScriptFieldsSchema, scriptsApi, type ScriptDefinition, type ScriptField } from "./api";

const scriptsKey = ["scripts"];

function ScriptInput({ field, disabled }: { field: ScriptField; disabled: boolean }) {
  const id = useId();
  if (field.type === "file") {
    return (
      <FileField
        label={field.label}
        name={field.key}
        accept={field.accept}
        hint={field.hint}
        required={field.required}
        disabled={disabled}
      />
    );
  }

  const hintId = `${id}-hint`;
  const props = { id, name: field.key, required: field.required, disabled, className: "text-input", "aria-describedby": field.hint ? hintId : undefined };
  const options = field.type === "boolean"
    ? [{ value: "true", label: "Да" }, { value: "false", label: "Нет" }]
    : field.options;

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{field.label}</label>
      {field.type === "select" || field.type === "boolean" ? (
        <select {...props} defaultValue="">
          <option value="">Выберите значение</option>
          {options?.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      ) : (
        <input
          {...props}
          type={field.type}
          step={field.type === "number" ? "any" : undefined}
        />
      )}
      {field.hint && <small className="hint" id={hintId}>{field.hint}</small>}
    </div>
  );
}

function ScriptUpload({ disabled, onAdded }: { disabled: boolean; onAdded: (script: ScriptDefinition) => void }) {
  const [inputError, setInputError] = useState("");
  const [message, setMessage] = useState("");
  const create = useMutation({ mutationFn: scriptsApi.create });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || create.isPending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const file = data.get("file");
    setInputError("");
    setMessage("");
    create.reset();

    if (!name || !(file instanceof File) || !file.size) {
      setInputError("Укажите название и выберите непустой файл скрипта.");
      return;
    }

    let rawInputs: unknown;
    try {
      rawInputs = JSON.parse(String(data.get("inputs") ?? "").trim() || "[]");
    } catch {
      setInputError("Описание входных данных должно быть корректным JSON.");
      return;
    }
    const inputs = ScriptFieldsSchema.safeParse(rawInputs);
    if (!inputs.success) {
      const issue = inputs.error.issues[0];
      const index = issue.path[0];
      setInputError(typeof index === "number"
        ? `Проверьте описание поля №${index + 1} в JSON.`
        : "Укажите массив полей с уникальными именами.");
      return;
    }

    data.set("name", name);
    data.set("inputs", JSON.stringify(inputs.data));
    create.mutate(data, { onSuccess: (script) => {
      form.reset();
      onAdded(script);
      setMessage("Скрипт добавлен.");
    } });
  }

  return (
    <details className="panel management-panel">
      <summary>Добавить скрипт</summary>
      <form className="feature-form management-content" onSubmit={submit}>
        <label className="field">
          <span className="field-label">Название скрипта</span>
          <input className="text-input" name="name" required disabled={disabled || create.isPending} />
        </label>
        <FileField label="Файл скрипта" name="file" required disabled={disabled || create.isPending} />
        <div className="field">
          <label className="field-label" htmlFor="script-inputs">Описание входных данных (JSON)</label>
          <textarea
            id="script-inputs"
            className="text-input manifest-input"
            name="inputs"
            rows={4}
            aria-describedby="script-inputs-hint"
            placeholder={'[{"key":"source","label":"Исходный TXT","type":"file","required":true,"accept":".txt"}]'}
            disabled={disabled || create.isPending}
          />
          <small className="hint" id="script-inputs-hint">Оставьте поле пустым, если скрипту не нужны входные данные.</small>
        </div>
        <div>
          <button type="submit" className="secondary-button" disabled={disabled || create.isPending}>
            {create.isPending ? "Загружаем…" : "Загрузить скрипт"}
          </button>
        </div>
        {(inputError || create.error) && <p className="error-box" role="alert">{inputError || create.error?.message}</p>}
        {message && <p className="feature-status" role="status">{message}</p>}
      </form>
    </details>
  );
}

export function Scripts() {
  const user = useOutletContext<User>();
  const queryClient = useQueryClient();
  const [scriptId, setScriptId] = useState("");
  const [inputError, setInputError] = useState("");
  const scripts = useQuery({ queryKey: scriptsKey, queryFn: ({ signal }) => scriptsApi.list(signal), retry: false });
  const run = useMutation({ mutationFn: scriptsApi.run });
  const selected = scripts.data?.find(({ id }) => id === scriptId) ?? scripts.data?.[0];

  function resetResult() {
    setInputError("");
    run.reset();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || run.isPending) return;
    resetResult();
    const data = new FormData(event.currentTarget);
    const inputs = new FormData();

    for (const field of selected.inputs) {
      const value = data.get(field.key);
      if (value instanceof File && value.name && !value.size) {
        setInputError(`Поле «${field.label}» содержит пустой файл.`);
        return;
      }

      const isProvided = value instanceof File ? Boolean(value.name) : Boolean(value?.trim());
      if (isProvided && value !== null) inputs.set(field.key, value);
      else if (field.required) {
        setInputError(`Заполните поле «${field.label}».`);
        return;
      }
    }

    run.mutate({ id: selected.id, inputs });
  }

  function addToList(script: ScriptDefinition) {
    queryClient.setQueryData<ScriptDefinition[]>(scriptsKey, (previous = []) => [
      ...previous.filter(({ id }) => id !== script.id), script,
    ]);
    void queryClient.invalidateQueries({ queryKey: scriptsKey });
  }

  return (
    <>
      <Heading title="Скрипты" />
      <div className="feature-stack">
        <section className="panel feature-row">
          <div>
            <h2>Нагрузка преподавателей</h2>
            <p className="hint">Создаёт ZIP с Word-документами из TXT.</p>
          </div>
          <Link className="secondary-button" to={workloadPath}>
            Открыть генератор <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </section>
        <section className="panel feature-stack">
          <h2>Запуск скрипта</h2>
          <QueryNotice loading={scripts.isLoading} error={scripts.error} retry={() => void scripts.refetch()} />
          {scripts.isSuccess && !selected && <p className="hint">Дополнительных скриптов пока нет.</p>}
          {selected && (
            <>
              <label className="field">
                <span className="field-label">Скрипт</span>
                <select className="text-input" value={selected.id} disabled={run.isPending} onChange={(event) => {
                  setScriptId(event.target.value);
                  resetResult();
                }}>
                  {scripts.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              {selected.description && <p className="hint">{selected.description}</p>}
              <form className="feature-form" key={selected.id} onSubmit={submit} onChange={resetResult} aria-busy={run.isPending}>
                {selected.inputs.map((field) => <ScriptInput key={field.key} field={field} disabled={run.isPending} />)}
                <div>
                  <button type="submit" className="primary-button" disabled={run.isPending}>
                    <Play size={16} aria-hidden="true" /> {run.isPending ? "Выполняется…" : "Запустить"}
                  </button>
                </div>
              </form>
            </>
          )}
          {(inputError || run.error) && <p className="error-box" role="alert">{inputError || run.error?.message}</p>}
          {run.data && ("download" in run.data
            ? <DownloadResult result={run.data.download} title="Результат готов" />
            : <p className="feature-status" role="status">{run.data.message}</p>)}
        </section>
        {user.roleId === "admin" && <ScriptUpload disabled={run.isPending} onAdded={addToList} />}
      </div>
    </>
  );
}
