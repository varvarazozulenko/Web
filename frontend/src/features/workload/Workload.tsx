import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  CheckCircle2,
  ChevronDown,
  Download,
  FileArchive,
  FileText,
  LoaderCircle,
} from "lucide-react";
import { Heading } from "../../components/Heading";
import {
  createWorkloadClient,
  validateWorkloadFile,
  type WorkloadArchive,
} from "./api";
import { SourceFileField } from "./SourceFileField";

const WorkloadFormSchema = z.object({
  file: z.instanceof(File).nullable(),
  templateId: z.string().min(1, "Выберите шаблон"),
});
type WorkloadForm = z.infer<typeof WorkloadFormSchema>;
const columns = [
  "Преподаватель",
  "Дисциплина",
  "Группа",
  "Курс",
  "Часы",
  "Пар в неделю",
];

function ArchiveResult({ archive }: { archive: WorkloadArchive }) {
  const [href, setHref] = useState<string>();
  useEffect(() => {
    const url = URL.createObjectURL(archive.file);
    setHref(url);
    return () => URL.revokeObjectURL(url);
  }, [archive]);
  return (
    <div className="archive-result">
      <CheckCircle2 size={21} aria-hidden="true" />
      <div className="result-details" role="status">
        <strong>Архив документов готов</strong>
        <span title={archive.filename}>{archive.filename}</span>
      </div>
      {href && (
        <a className="secondary-button" href={href} download={archive.filename}>
          <Download size={17} aria-hidden="true" /> Скачать ZIP
        </a>
      )}
    </div>
  );
}

export function Workload() {
  const client = useMemo(() => createWorkloadClient(), []);
  const templates = useQuery({
    queryKey: ["workload-templates"],
    queryFn: ({ signal }) => client.listTemplates(signal),
    staleTime: 60_000,
  });
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<WorkloadForm>({
    resolver: zodResolver(WorkloadFormSchema),
    defaultValues: { file: null, templateId: "" },
  });
  const file = watch("file");
  const templateId = watch("templateId");
  useEffect(() => {
    if (!templateId && templates.data?.length === 1)
      setValue("templateId", templates.data[0].id);
  }, [templates.data, templateId, setValue]);
  const mutation = useMutation({
    mutationFn: ({
      file: selected,
      template,
    }: {
      file: File;
      template: string;
    }) => client.generate(selected, template),
  });
  const fileError = file ? validateWorkloadFile(file) : undefined;
  const onSubmit = handleSubmit(
    ({ file: selected, templateId: selectedTemplate }) => {
      if (!selected) return;
      mutation.mutate({ file: selected, template: selectedTemplate });
    },
  );

  return (
    <>
      <Heading
        title="Нагрузка преподавателей"
        description="Пакетная генерация индивидуальных документов из ведомости в формате TSV/UTF-8."
      />
      <div className="workload-grid">
        <section className="panel workload-panel">
          <h2>Параметры генерации</h2>
          <form
            onSubmit={(event) => void onSubmit(event)}
            aria-busy={mutation.isPending}
          >
            <div className="form-fields">
              <SourceFileField
                file={file}
                error={fileError ?? null}
                disabled={mutation.isPending}
                onSelect={(files) => {
                  const selected = files.item(0);
                  setValue("file", selected, { shouldValidate: true });
                  mutation.reset();
                }}
                onRemove={() => {
                  setValue("file", null, { shouldValidate: true });
                  mutation.reset();
                }}
              />
              <label className="field">
                <span className="field-label">Шаблон документа</span>
                <div className="select-wrap">
                  <select
                    className="text-input"
                    disabled={
                      mutation.isPending ||
                      templates.isLoading ||
                      !templates.data?.length
                    }
                    {...register("templateId")}
                  >
                    <option value="">
                      {templates.isLoading
                        ? "Загрузка шаблонов…"
                        : templates.data?.length
                          ? "Выберите шаблон"
                          : "Нет доступных шаблонов"}
                    </option>
                    {templates.data?.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={18} aria-hidden="true" />
                </div>
                {errors.templateId && (
                  <small className="field-error">
                    {errors.templateId.message}
                  </small>
                )}
              </label>
            </div>
            <div className="form-actions">
              <button
                className="primary-button"
                type="submit"
                disabled={
                  !file ||
                  Boolean(fileError) ||
                  !templateId ||
                  mutation.isPending ||
                  !templates.data?.length
                }
              >
                {mutation.isPending ? (
                  <LoaderCircle
                    className="spinner"
                    size={18}
                    aria-hidden="true"
                  />
                ) : (
                  <FileArchive size={18} aria-hidden="true" />
                )}
                {mutation.isPending ? "Формируем архив…" : "Сформировать ZIP"}
              </button>
              <button
                className="secondary-button"
                type="button"
                disabled={templates.isFetching}
                onClick={() => void templates.refetch()}
              >
                {templates.isFetching ? "Обновление…" : "Обновить шаблоны"}
              </button>
            </div>
            {templates.isError && (
              <p className="error-box" role="alert">
                {templates.error.message}{" "}
                <button
                  type="button"
                  className="text-action"
                  onClick={() => void templates.refetch()}
                >
                  Повторить
                </button>
              </p>
            )}
            {mutation.isError && (
              <p className="error-box" role="alert">
                {mutation.error.message}{" "}
                <button
                  className="text-action"
                  type="button"
                  disabled={mutation.isPending || !file || !templateId}
                  onClick={() =>
                    file && mutation.mutate({ file, template: templateId })
                  }
                >
                  Повторить
                </button>
              </p>
            )}
            {mutation.data && <ArchiveResult archive={mutation.data} />}
          </form>
        </section>
        <aside className="panel format-panel">
          <div className="format-heading">
            <FileText size={19} aria-hidden="true" />
            <h2>Формат входного файла</h2>
          </div>
          <p>
            Каждая строка должна содержать шесть заполненных полей, разделённых
            табуляцией.
          </p>
          <ol className="format-columns">
            {columns.map((column) => (
              <li key={column}>{column}</li>
            ))}
          </ol>
          <p>
            После загрузки сервер сформирует отдельный документ Word для каждого
            преподавателя и соберёт их в ZIP.
          </p>
        </aside>
      </div>
    </>
  );
}
