import { useEffect, useId, useRef, useState, type ChangeEventHandler } from "react";

type FileFieldProps = {
  label: string;
  name: string;
  accept?: string | null;
  hint?: string | null;
  required?: boolean;
  disabled?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
};

export function FileField({ label, name, accept, hint, required, disabled, onChange }: FileFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    const input = inputRef.current;
    const form = input?.form;
    if (!input || !form) return;

    const reset = () => {
      input.setCustomValidity("");
      setFileName("");
    };

    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);

  return (
    <label className="field">
      <span className="field-label" id={`${id}-label`}>{label}</span>
      <span className="text-input file-field">
        <input
          ref={inputRef}
          type="file"
          name={name}
          accept={accept ?? undefined}
          aria-labelledby={`${id}-label`}
          aria-describedby={hint ? `${id}-hint` : undefined}
          required={required}
          disabled={disabled}
          onInvalid={(event) => event.currentTarget.setCustomValidity("Выберите файл.")}
          onChange={(event) => {
            event.currentTarget.setCustomValidity("");
            setFileName(event.currentTarget.files?.[0]?.name ?? "");
            onChange?.(event);
          }}
        />
        <span className="file-field-button" aria-hidden="true">Выбрать файл</span>
        <span className="file-field-name" role="status" title={fileName || undefined}>
          {fileName || "Файл не выбран"}
        </span>
      </span>
      {hint && <small className="hint" id={`${id}-hint`}>{hint}</small>}
    </label>
  );
}
