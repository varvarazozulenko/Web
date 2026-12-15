export interface WorkloadTemplate {
  id: string;
  name: string;
}

export interface WorkloadArchive {
  file: Blob;
  filename: string;
}

export interface WorkloadClient {
  listTemplates(signal?: AbortSignal): Promise<WorkloadTemplate[]>;
  generate(file: File, templateId: string, signal?: AbortSignal): Promise<WorkloadArchive>;
}

const demoTemplate = { id: 'demo', name: 'Демонстрационный шаблон' };
const demoArchive = new URL('./demo/workload-example.zip', import.meta.url);
const defaultFilename = 'нагрузка.zip';

export function validateWorkloadFile(file: File): string | undefined {
  if (!file.name.toLowerCase().endsWith('.txt')) {
    return 'Выберите файл с расширением .txt.';
  }

  if (file.size === 0) {
    return 'Файл пуст. Выберите TXT с данными о нагрузке.';
  }
}

async function requireSuccess(response: Response, fallback: string): Promise<void> {
  if (response.ok) return;

  const body: { detail?: unknown; message?: unknown } | null = await response.json().catch(() => null);
  const message = body?.message ?? body?.detail;
  if (typeof message === 'string' && message.trim()) {
    throw new Error(message);
  }

  throw new Error(`${fallback} (HTTP ${response.status}).`);
}

function readArchiveFilename(disposition: string | null): string {
  const encoded = disposition?.match(/filename\*=UTF-8'[^']*'([^;]+)/i)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded.trim());
    } catch {
      // Use the ordinary filename or the default if the encoded value is invalid.
    }
  }

  const ordinary = disposition?.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);
  return ordinary?.[1] ?? ordinary?.[2]?.trim() ?? defaultFilename;
}

export function createWorkloadClient(apiBase?: string): WorkloadClient {
  const base = apiBase?.trim().replace(/\/+$/, '');

  return {
    async listTemplates(signal) {
      if (!base) return [demoTemplate];

      const response = await fetch(`${base}/workload/templates`, { signal });
      await requireSuccess(response, 'Не удалось получить шаблоны');
      const templates: unknown = await response.json().catch(() => null);
      if (!Array.isArray(templates) || !templates.every((template: WorkloadTemplate | null) => (
        typeof template?.id === 'string' && typeof template?.name === 'string'
      ))) {
        throw new Error('Сервер вернул список шаблонов в неожиданном формате.');
      }
      return templates;
    },

    async generate(file, templateId, signal) {
      const fileError = validateWorkloadFile(file);
      if (fileError) throw new Error(fileError);
      if (!templateId) throw new Error('Выберите шаблон.');

      if (!base) {
        const response = await fetch(demoArchive, { signal });
        await requireSuccess(response, 'Не удалось загрузить демонстрационный архив');
        return { file: await response.blob(), filename: 'нагрузка-пример.zip' };
      }

      const form = new FormData();
      form.append('file', file);
      form.append('template_id', templateId);

      const response = await fetch(`${base}/workload/generate`, {
        method: 'POST',
        body: form,
        signal,
      });

      await requireSuccess(response, 'Не удалось сформировать архив');
      const mimeType = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
      if (mimeType !== 'application/zip' && mimeType !== 'application/octet-stream') {
        throw new Error('Сервер вернул ответ в другом формате. Ожидался ZIP-архив.');
      }

      return {
        file: await response.blob(),
        filename: readArchiveFilename(response.headers.get('Content-Disposition')),
      };
    },
  };
}
