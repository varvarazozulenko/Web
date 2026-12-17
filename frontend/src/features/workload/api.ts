import { z } from "zod";
import { ApiError, apiRequest } from "../../shared/api";

export const WorkloadTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type WorkloadTemplate = z.infer<typeof WorkloadTemplateSchema>;
export interface WorkloadArchive {
  file: Blob;
  filename: string;
}
export interface WorkloadClient {
  listTemplates(signal?: AbortSignal): Promise<WorkloadTemplate[]>;
  generate(
    file: File,
    templateId: string,
    signal?: AbortSignal,
  ): Promise<WorkloadArchive>;
}
const TemplatesSchema = z.array(WorkloadTemplateSchema);

export function validateWorkloadFile(file: File): string | undefined {
  if (!file.name.toLowerCase().endsWith(".txt"))
    return "Выберите файл с расширением .txt.";
  if (!file.size) return "Файл пуст. Выберите TXT с данными о нагрузке.";
}

export function createWorkloadClient(): WorkloadClient {
  return {
    listTemplates(signal) {
      return apiRequest("/workload/templates", TemplatesSchema, { signal });
    },
    async generate(file, templateId, signal) {
      const fileError = validateWorkloadFile(file);
      if (fileError) throw new ApiError(fileError);
      if (!templateId) throw new ApiError("Выберите шаблон.");
      const form = new FormData();
      form.append("file", file);
      form.append("template_id", templateId);
      let response: Response;
      try {
        response = await fetch(
          `${(import.meta.env.VITE_API_BASE || "/api/v1").replace(/\/$/, "")}/workload/generate`,
          {
            method: "POST",
            body: form,
            signal,
            headers: localStorage.getItem("auth_token")
              ? {
                  Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
                }
              : undefined,
          },
        );
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          throw error;
        throw new ApiError(
          "Не удалось связаться с сервером. Проверьте подключение и повторите запрос.",
        );
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          detail?: unknown;
          error?: { message?: unknown };
        } | null;
        if (response.status === 401) {
          localStorage.removeItem("auth_token");
          localStorage.removeItem("auth_user");
        }
        const message =
          typeof body?.error?.message === "string"
            ? body.error.message
            : typeof body?.detail === "string"
              ? body.detail
              : `Не удалось сформировать архив (HTTP ${response.status}).`;
        throw new ApiError(message, response.status);
      }
      const contentType = response.headers
        .get("Content-Type")
        ?.split(";")[0]
        .trim()
        .toLowerCase();
      if (
        contentType !== "application/zip" &&
        contentType !== "application/octet-stream"
      )
        throw new ApiError("Сервер вернул архив в неожиданном формате.");
      return { file: await response.blob(), filename: "workload.zip" };
    },
  };
}
