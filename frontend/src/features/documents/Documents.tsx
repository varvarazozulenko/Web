import { FileText, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useOutletContext } from "react-router";
import { DownloadResult } from "../../components/DownloadResult";
import { Heading } from "../../components/Heading";
import { QueryNotice } from "../../components/QueryNotice";
import type { User } from "../auth/api";
import { documentsApi, type DocumentTemplate } from "./api";

const templatesKey = ["document-templates"];

function TemplateManagement({
  selected,
  disabled,
  onSaved,
}: {
  selected?: DocumentTemplate;
  disabled: boolean;
  onSaved: (template: DocumentTemplate) => void;
}) {
  const [message, setMessage] = useState("");
  const [inputError, setInputError] = useState("");
  const create = useMutation({ mutationFn: documentsApi.create });
  const duplicate = useMutation({ mutationFn: documentsApi.duplicate });
  const busy = disabled || create.isPending || duplicate.isPending;

  function addTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const file = data.get("file");
    setInputError("");
    setMessage("");
    duplicate.reset();
    create.reset();

    if (!name || !(file instanceof File) || !file.size || !/\.docx$/i.test(file.name)) {
      setInputError("Укажите название и выберите непустой Word-шаблон в формате DOCX.");
      return;
    }

    data.set("name", name);
    create.mutate(data, { onSuccess: (template) => {
      form.reset();
      onSaved(template);
      setMessage("Шаблон добавлен.");
    } });
  }

  function copyTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busy) return;
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    setInputError("");
    setMessage("");
    create.reset();
    duplicate.reset();

    if (!name) {
      setInputError("Введите название копии.");
      return;
    }

    duplicate.mutate({ id: selected.id, name }, { onSuccess: (template) => {
      onSaved(template);
      setMessage("Копия шаблона создана.");
    } });
  }

  const error = inputError || create.error?.message || duplicate.error?.message;

  return (
    <details className="panel management-panel">
      <summary>Управление шаблонами</summary>
      <div className="feature-stack management-content">
        <form className="feature-form" onSubmit={addTemplate}>
          <h2>Добавить Word-шаблон</h2>
          <label className="field">
            <span className="field-label">Название шаблона</span>
            <input className="text-input" name="name" required disabled={busy} />
          </label>
          <label className="field">
            <span className="field-label">Файл шаблона</span>
            <input className="text-input" type="file" name="file" accept=".docx" required disabled={busy} />
          </label>
          <div>
            <button type="submit" className="secondary-button" disabled={busy}>
              <Plus size={16} aria-hidden="true" /> {create.isPending ? "Добавляем…" : "Добавить шаблон"}
            </button>
          </div>
        </form>
        {selected && (
          <form className="feature-form feature-divider" key={selected.id} onSubmit={copyTemplate}>
            <h2>Дублировать выбранный шаблон</h2>
            <label className="field">
              <span className="field-label">Название копии</span>
              <input className="text-input" name="name" defaultValue={`${selected.name} (копия)`} required disabled={busy} />
            </label>
            <div>
              <button type="submit" className="secondary-button" disabled={busy}>
                {duplicate.isPending ? "Копируем…" : "Создать копию"}
              </button>
            </div>
          </form>
        )}
        {error && <p className="error-box" role="alert">{error}</p>}
        {message && <p className="feature-status" role="status">{message}</p>}
      </div>
    </details>
  );
}

export function Documents() {
  const user = useOutletContext<User>();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState("");
  const [fileError, setFileError] = useState("");
  const templates = useQuery({
    queryKey: templatesKey,
    queryFn: ({ signal }) => documentsApi.templates(signal),
    retry: false,
  });
  const generate = useMutation({ mutationFn: documentsApi.generate });
  const selected = templates.data?.find(({ id }) => id === selectedId) ?? templates.data?.[0];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || generate.isPending) return;
    const form = new FormData(event.currentTarget);
    const file = form.get("file");

    if (!(file instanceof File) || !file.size) {
      generate.reset();
      setFileError("Выберите непустой файл с данными.");
      return;
    }

    setFileError("");
    form.set("template_id", selected.id);
    generate.mutate(form);
  }

  function saveTemplate(template: DocumentTemplate) {
    queryClient.setQueryData<DocumentTemplate[]>(templatesKey, (previous = []) => [
      ...previous.filter(({ id }) => id !== template.id), template,
    ]);
    void queryClient.invalidateQueries({ queryKey: templatesKey });
  }

  return (
    <>
      <Heading title="Генерация документов" description="Выберите Word-шаблон и загрузите файл с данными." />
      <div className="feature-stack">
        <section className="panel feature-stack">
          <QueryNotice loading={templates.isLoading} error={templates.error} retry={() => void templates.refetch()} />
          {templates.isSuccess && !selected && <p className="hint">Шаблонов пока нет.</p>}
          {selected && (
            <form className="feature-form" onSubmit={submit} aria-busy={generate.isPending}>
              <label className="field">
                <span className="field-label">Шаблон документа</span>
                <select className="text-input" value={selected.id} disabled={generate.isPending} onChange={(event) => {
                  setSelectedId(event.target.value);
                  setFileError("");
                  generate.reset();
                }}>
                  {templates.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <div className="field" key={selected.id}>
                <label className="field-label" htmlFor="document-data-file">Файл с данными</label>
                <input id="document-data-file" className="text-input" name="file" type="file" aria-describedby={selected.data_hint ? "document-data-hint" : undefined} accept={selected.data_accept ?? undefined} required disabled={generate.isPending} onChange={() => {
                  setFileError("");
                  generate.reset();
                }} />
                {selected.data_hint && <small id="document-data-hint" className="hint">{selected.data_hint}</small>}
              </div>
              <div>
                <button className="primary-button" type="submit" disabled={generate.isPending}>
                  <FileText size={17} aria-hidden="true" /> {generate.isPending ? "Формируем…" : "Сформировать DOCX"}
                </button>
              </div>
            </form>
          )}
          {(fileError || generate.error) && <p className="error-box" role="alert">{fileError || generate.error?.message}</p>}
          {generate.data && <DownloadResult result={generate.data} title="Документ готов" />}
        </section>
        {user.roleId === "admin" && <TemplateManagement selected={selected} disabled={generate.isPending} onSaved={saveTemplate} />}
      </div>
    </>
  );
}
