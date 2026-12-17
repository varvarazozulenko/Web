import { FileText, Upload, X } from "lucide-react";
import { useRef, useState } from "react";

const byteFormat = new Intl.NumberFormat("ru-RU", {
  style: "unit",
  unit: "byte",
});
const kilobyteFormat = new Intl.NumberFormat("ru-RU", {
  style: "unit",
  unit: "kilobyte",
  maximumFractionDigits: 1,
});

export function SourceFileField({
  file,
  error,
  disabled,
  onSelect,
  onRemove,
}: {
  file: File | null;
  error: string | null;
  disabled: boolean;
  onSelect: (files: FileList) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div className="field" role="group" aria-labelledby="source-label">
      <span className="field-label" id="source-label">
        Файл с нагрузкой
      </span>
      <input
        hidden
        ref={inputRef}
        type="file"
        accept=".txt,text/plain"
        aria-label="Файл с нагрузкой"
        disabled={disabled}
        onChange={(event) => {
          if (event.currentTarget.files?.length)
            onSelect(event.currentTarget.files);
          event.currentTarget.value = "";
        }}
      />
      <div
        className={`drop-zone${dragging ? " drop-zone-active" : ""}${file ? " drop-zone-selected" : ""}${error ? " drop-zone-invalid" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) {
            event.dataTransfer.dropEffect = "copy";
            setDragging(true);
          }
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled && event.dataTransfer.files.length)
            onSelect(event.dataTransfer.files);
        }}
      >
        {file ? (
          <div className="selected-file">
            <span className="action-mark" aria-hidden="true">
              <FileText size={22} />
            </span>
            <div className="file-details" role="status">
              <strong title={file.name}>{file.name}</strong>
              <span>
                {file.size < 1000
                  ? byteFormat.format(file.size)
                  : kilobyteFormat.format(file.size / 1000)}
              </span>
            </div>
            <button
              type="button"
              className="text-action"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              Заменить
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="Убрать файл"
              disabled={disabled}
              onClick={onRemove}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="upload-button"
            disabled={disabled}
            aria-describedby={error ? "source-error" : "source-help"}
            onClick={() => inputRef.current?.click()}
          >
            <span className="action-mark" aria-hidden="true">
              <Upload size={23} />
            </span>
            <span className="upload-message">
              <strong>Выберите файл</strong> или перетащите его сюда
            </span>
            <span className="hint" id="source-help">
              TXT в кодировке UTF-8
            </span>
          </button>
        )}
      </div>
      {error && (
        <p className="field-error" id="source-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
