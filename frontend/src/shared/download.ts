export interface DownloadFile {
  file: Blob;
  filename: string;
}

export function responseType(response: Response): string {
  return response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() ?? "";
}

function downloadName(disposition: string, fallback: string): string {
  const encoded = disposition.match(/filename\*=UTF-8'[^']*'([^;]+)/i)?.[1];
  const plain = disposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);
  let name = plain?.[1] ?? plain?.[2];

  if (encoded) {
    try { name = decodeURIComponent(encoded.trim()); } catch { /* Use the plain filename. */ }
  }

  return name?.split(/[/\\]/).pop()?.trim() || fallback;
}

export async function readDownload(response: Response, fallback: string): Promise<DownloadFile> {
  return {
    file: await response.blob(),
    filename: downloadName(response.headers.get("Content-Disposition") ?? "", fallback),
  };
}
