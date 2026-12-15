import {
  CheckCircle2,
  ChevronDown,
  Download,
  FileArchive,
  FileText,
  LoaderCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { PageHeading } from "../../components/PageHeading";
import {
  createWorkloadClient,
  validateWorkloadFile,
  type WorkloadArchive,
  type WorkloadTemplate,
} from "./api";
import { SourceFileField } from "./SourceFileField";

type Templates =
  | { phase: "loading" }
  | { phase: "ready"; items: WorkloadTemplate[] }
  | { phase: "error"; message: string };

type Generation =
  | { phase: "idle" | "generating" }
  | { phase: "error"; message: string }
  | { phase: "ready"; archive: WorkloadArchive };

const sampleFile = new URL("./demo/workload-example.txt", import.meta.url).href;
const columns = [
  "Преподаватель",
  "Дисциплина",
  "Группа",
  "Курс",
  "Часы",
  "Пар в неделю",
];

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.name !== "TypeError"
    ? error.message
    : fallback;
}

function ArchiveResult({
  archive,
  isDemo,
}: {
  archive: WorkloadArchive;
  isDemo: boolean;
}) {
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
        <strong>{isDemo ? "Пример архива готов" : "Архив готов"}</strong>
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

export function WorkloadPage({ apiBase }: { apiBase?: string }) {
  const client = useMemo(() => createWorkloadClient(apiBase), [apiBase]);
  const isDemo = !apiBase?.trim();
  const [templates, setTemplates] = useState<Templates>({ phase: "loading" });
  const [templateId, setTemplateId] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [generation, setGeneration] = useState<Generation>({ phase: "idle" });
  const generationRequest = useRef<AbortController | null>(null);
  const isGenerating = generation.phase === "generating";

  useEffect(() => {
    const request = new AbortController();
    client
      .listTemplates(request.signal)
      .then((items) => {
        if (request.signal.aborted) return;
        setTemplates({ phase: "ready", items });
        setTemplateId(items.length === 1 ? items[0].id : "");
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) {
          setTemplates({
            phase: "error",
            message: errorMessage(
              error,
              "Не удалось загрузить шаблоны. Проверьте подключение.",
            ),
          });
        }
      });

    return () => request.abort();
  }, [client, attempt]);

  useEffect(() => () => generationRequest.current?.abort(), []);

  function selectFiles(files: FileList) {
    const first = files[0];
    if (!first) return;
    const validation =
      files.length > 1
        ? "Выберите один TXT-файл."
        : validateWorkloadFile(first);
    setFileError(validation ?? null);
    setFile(validation ? null : first);
    setGeneration({ phase: "idle" });
  }

  function removeFile() {
    setFile(null);
    setFileError(null);
    setGeneration({ phase: "idle" });
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !templateId || generationRequest.current) return;

    const request = new AbortController();
    generationRequest.current = request;
    setGeneration({ phase: "generating" });

    try {
      const archive = await client.generate(file, templateId, request.signal);
      if (!request.signal.aborted) setGeneration({ phase: "ready", archive });
    } catch (error) {
      if (!request.signal.aborted) {
        setGeneration({
          phase: "error",
          message: errorMessage(
            error,
            "Не удалось связаться с сервером. Попробуйте ещё раз.",
          ),
        });
      }
    } finally {
      generationRequest.current = null;
    }
  }

  const templatePlaceholder =
    templates.phase === "loading"
      ? "Загрузка шаблонов…"
      : templates.phase === "error"
        ? "Шаблоны недоступны"
        : templates.items.length === 0
          ? "Пока нет доступных шаблонов"
          : "Выберите шаблон";

  return (
    <>
      <PageHeading
        title="Нагрузка преподавателей"
        description="Сформируйте Word-документы по данным о преподавательской нагрузке."
      />
      <div className="workload-grid">
        <section
          className="panel workload-panel"
          aria-labelledby="generation-title"
        >
          <h2 id="generation-title">Параметры генерации</h2>
          <form onSubmit={generate} aria-busy={isGenerating}>
            <div className="form-fields">
              <SourceFileField
                file={file}
                error={fileError}
                disabled={isGenerating}
                onSelect={selectFiles}
                onRemove={removeFile}
              />
              <div className="field">
                <label className="field-label" htmlFor="workload-template">
                  Шаблон документа
                </label>
                <div className="select-wrap">
                  <select
                    id="workload-template"
                    value={templateId}
                    disabled={
                      isGenerating ||
                      templates.phase !== "ready" ||
                      templates.items.length === 0
                    }
                    onChange={(event) => {
                      setTemplateId(event.target.value);
                      setGeneration({ phase: "idle" });
                    }}
                  >
                    <option value="" disabled>
                      {templatePlaceholder}
                    </option>
                    {templates.phase === "ready" &&
                      templates.items.map(({ id, name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                  </select>
                  <ChevronDown size={18} aria-hidden="true" />
                </div>
                {templates.phase === "error" && (
                  <div className="template-error">
                    <p className="field-error" role="alert">
                      {templates.message}
                    </p>
                    <button
                      className="text-action"
                      type="button"
                      onClick={() => {
                        setTemplates({ phase: "loading" });
                        setAttempt(attempt + 1);
                      }}
                    >
                      Повторить загрузку
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="form-actions">
              <button
                className="primary-button"
                type="submit"
                disabled={!file || !templateId || isGenerating}
              >
                {isGenerating ? (
                  <LoaderCircle
                    className="spinner"
                    size={18}
                    aria-hidden="true"
                  />
                ) : (
                  <FileArchive size={18} aria-hidden="true" />
                )}
                {isGenerating ? "Формируем архив…" : "Сформировать ZIP"}
              </button>
              {isDemo && (
                <p className="hint">В демо скачивается архив с примером.</p>
              )}
            </div>
            {generation.phase === "error" && (
              <p className="error-box" role="alert">
                {generation.message}
              </p>
            )}
            {generation.phase === "ready" && (
              <ArchiveResult archive={generation.archive} isDemo={isDemo} />
            )}
          </form>
        </section>
        <aside className="panel format-panel" aria-labelledby="format-title">
          <div className="format-heading">
            <FileText size={19} aria-hidden="true" />
            <h2 id="format-title">Формат файла</h2>
          </div>
          <p>В каждой строке шесть столбцов, разделённых табуляцией.</p>
          <ol className="format-columns">
            {columns.map((column) => (
              <li key={column}>{column}</li>
            ))}
          </ol>
          <p>
            После каждого преподавателя добавьте строку <strong>ИТОГО</strong> с
            общим числом часов и пар.
          </p>
          <a
            className="text-action"
            href={sampleFile}
            download="пример-нагрузки.txt"
          >
            <Download size={17} aria-hidden="true" /> Скачать пример TXT
          </a>
        </aside>
      </div>
    </>
  );
}
