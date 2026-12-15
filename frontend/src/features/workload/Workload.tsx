import {
  CheckCircle2,
  ChevronDown,
  Download,
  FileArchive,
  FileText,
  LoaderCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Heading } from "../../components/Heading";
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
  "РџСЂРµРїРѕРґР°РІР°С‚РµР»СЊ",
  "Р”РёСЃС†РёРїР»РёРЅР°",
  "Р“СЂСѓРїРїР°",
  "РљСѓСЂСЃ",
  "Р§Р°СЃС‹",
  "РџР°СЂ РІ РЅРµРґРµР»СЋ",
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
        <strong>{isDemo ? "РџСЂРёРјРµСЂ Р°СЂС…РёРІР° РіРѕС‚РѕРІ" : "РђСЂС…РёРІ РіРѕС‚РѕРІ"}</strong>
        <span title={archive.filename}>{archive.filename}</span>
      </div>
      {href && (
        <a className="secondary-button" href={href} download={archive.filename}>
          <Download size={17} aria-hidden="true" /> РЎРєР°С‡Р°С‚СЊ ZIP
        </a>
      )}
    </div>
  );
}

export function Workload({ apiBase }: { apiBase?: string }) {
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
              "РќРµ СѓРґР°Р»РѕСЃСЊ Р·Р°РіСЂСѓР·РёС‚СЊ С€Р°Р±Р»РѕРЅС‹. РџСЂРѕРІРµСЂСЊС‚Рµ РїРѕРґРєР»СЋС‡РµРЅРёРµ.",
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
        ? "Р’С‹Р±РµСЂРёС‚Рµ РѕРґРёРЅ TXT-С„Р°Р№Р»."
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
            "РќРµ СѓРґР°Р»РѕСЃСЊ СЃРІСЏР·Р°С‚СЊСЃСЏ СЃ СЃРµСЂРІРµСЂРѕРј. РџРѕРїСЂРѕР±СѓР№С‚Рµ РµС‰С‘ СЂР°Р·.",
          ),
        });
      }
    } finally {
      generationRequest.current = null;
    }
  }

  const templatePlaceholder =
    templates.phase === "loading"
      ? "Р—Р°РіСЂСѓР·РєР° С€Р°Р±Р»РѕРЅРѕРІвЂ¦"
      : templates.phase === "error"
        ? "РЁР°Р±Р»РѕРЅС‹ РЅРµРґРѕСЃС‚СѓРїРЅС‹"
        : templates.items.length === 0
          ? "РџРѕРєР° РЅРµС‚ РґРѕСЃС‚СѓРїРЅС‹С… С€Р°Р±Р»РѕРЅРѕРІ"
          : "Р’С‹Р±РµСЂРёС‚Рµ С€Р°Р±Р»РѕРЅ";

  return (
    <>
      <Heading
        title="РќР°РіСЂСѓР·РєР° РїСЂРµРїРѕРґР°РІР°С‚РµР»РµР№"
        description="РЎС„РѕСЂРјРёСЂСѓР№С‚Рµ Word-РґРѕРєСѓРјРµРЅС‚С‹ РїРѕ РґР°РЅРЅС‹Рј Рѕ РїСЂРµРїРѕРґР°РІР°С‚РµР»СЊСЃРєРѕР№ РЅР°РіСЂСѓР·РєРµ."
      />
      <div className="workload-grid">
        <section
          className="panel workload-panel"
          aria-labelledby="generation-title"
        >
          <h2 id="generation-title">РџР°СЂР°РјРµС‚СЂС‹ РіРµРЅРµСЂР°С†РёРё</h2>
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
                  РЁР°Р±Р»РѕРЅ РґРѕРєСѓРјРµРЅС‚Р°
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
                      РџРѕРІС‚РѕСЂРёС‚СЊ Р·Р°РіСЂСѓР·РєСѓ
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
                {isGenerating ? "Р¤РѕСЂРјРёСЂСѓРµРј Р°СЂС…РёРІвЂ¦" : "РЎС„РѕСЂРјРёСЂРѕРІР°С‚СЊ ZIP"}
              </button>
              {isDemo && (
                <p className="hint">Р’ РґРµРјРѕ СЃРєР°С‡РёРІР°РµС‚СЃСЏ Р°СЂС…РёРІ СЃ РїСЂРёРјРµСЂРѕРј.</p>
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
            <h2 id="format-title">Р¤РѕСЂРјР°С‚ С„Р°Р№Р»Р°</h2>
          </div>
          <p>Р’ РєР°Р¶РґРѕР№ СЃС‚СЂРѕРєРµ С€РµСЃС‚СЊ СЃС‚РѕР»Р±С†РѕРІ, СЂР°Р·РґРµР»С‘РЅРЅС‹С… С‚Р°Р±СѓР»СЏС†РёРµР№.</p>
          <ol className="format-columns">
            {columns.map((column) => (
              <li key={column}>{column}</li>
            ))}
          </ol>
          <p>
            РџРѕСЃР»Рµ РєР°Р¶РґРѕРіРѕ РїСЂРµРїРѕРґР°РІР°С‚РµР»СЏ РґРѕР±Р°РІСЊС‚Рµ СЃС‚СЂРѕРєСѓ <strong>РРўРћР“Рћ</strong> СЃ
            РѕР±С‰РёРј С‡РёСЃР»РѕРј С‡Р°СЃРѕРІ Рё РїР°СЂ.
          </p>
          <a
            className="text-action"
            href={sampleFile}
            download="РїСЂРёРјРµСЂ-РЅР°РіСЂСѓР·РєРё.txt"
          >
            <Download size={17} aria-hidden="true" /> РЎРєР°С‡Р°С‚СЊ РїСЂРёРјРµСЂ TXT
          </a>
        </aside>
      </div>
    </>
  );
}

