import { z } from "zod";
import { ApiError, apiRequest, apiResponse, readApiJson } from "../../shared/api";
import { readDownload, responseType, type DownloadFile } from "../../shared/download";

const FieldSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(["text", "number", "date", "boolean", "select", "file"]),
  required: z.boolean().default(false),
  accept: z.string().nullish(),
  hint: z.string().nullish(),
  options: z.array(z.object({ value: z.string().min(1), label: z.string().min(1) })).optional(),
}).refine((field) => field.type !== "select" || Boolean(field.options?.length), {
  message: "Для поля select укажите варианты в options.",
});

export const ScriptFieldsSchema = z.array(FieldSchema).refine(
  (fields) => new Set(fields.map(({ key }) => key)).size === fields.length,
  { message: "Имена полей должны быть уникальными." },
);

const ScriptSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullish(),
  inputs: ScriptFieldsSchema,
});

export type ScriptDefinition = z.infer<typeof ScriptSchema>;
export type ScriptField = z.infer<typeof FieldSchema>;

type ScriptResult = { message: string } | { download: DownloadFile };

export const scriptsApi = {
  list: (signal?: AbortSignal) => apiRequest("/scripts", z.array(ScriptSchema), { signal }),
  create: (form: FormData) => apiRequest("/scripts", ScriptSchema, { method: "POST", body: form }),

  async run({ id, inputs }: { id: string; inputs: FormData }): Promise<ScriptResult> {
    const response = await apiResponse(`/scripts/${encodeURIComponent(id)}/run`, { method: "POST", body: inputs });
    if (responseType(response) === "application/json") {
      return readApiJson(response, z.object({ message: z.string().min(1) }));
    }
    if (!response.headers.get("Content-Disposition")) {
      throw new ApiError("Сервер вернул результат в неожиданном формате.");
    }
    return { download: await readDownload(response, "result") };
  },
};
