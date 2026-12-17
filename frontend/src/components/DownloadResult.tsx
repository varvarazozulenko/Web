import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import type { DownloadFile } from "../shared/download";

export function DownloadResult({ result, title }: { result: DownloadFile; title: string }) {
  const [href, setHref] = useState<string>();

  useEffect(() => {
    const url = URL.createObjectURL(result.file);
    setHref(url);
    return () => URL.revokeObjectURL(url);
  }, [result.file]);

  return (
    <div className="archive-result">
      <div className="result-details" role="status">
        <strong>{title}</strong>
        <span title={result.filename}>{result.filename}</span>
      </div>
      {href && (
        <a className="secondary-button" href={href} download={result.filename}>
          <Download size={17} aria-hidden="true" /> Скачать файл
        </a>
      )}
    </div>
  );
}
