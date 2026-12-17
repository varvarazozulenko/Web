import { z } from "zod";
import { ApiError, apiRequest, apiResponse } from "../../shared/api";
import { readDownload, responseType } from "../../shared/download";

const TemplateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  data_accept: z.string().nullish(),
  data_hint: z.string().nullish(),
});

export type DocumentTemplate = z.infer<typeof TemplateSchema>;

export const documentsApi = {
  templates: (signal?: AbortSignal) => apiRequest("/documents/templates", z.array(TemplateSchema), { signal }),

  create: (form: FormData) => apiRequest("/documents/templates", TemplateSchema, { method: "POST", body: form }),

  duplicate: ({ id, name }: { id: string; name: string }) => apiRequest(
    `/documents/templates/${encodeURIComponent(id)}/duplicate`,
    TemplateSchema,
    { method: "POST", body: JSON.stringify({ name }) },
  ),

  async generate(form: FormData) {
    const response = await apiResponse("/documents/generate", { method: "POST", body: form });
    const mime = responseType(response);
    if (mime !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document" && mime !== "application/octet-stream") {
      throw new ApiError("Сервер вернул файл в неожиданном формате. Ожидался DOCX.");
    }
    return readDownload(response, "document.docx");
  },
};
