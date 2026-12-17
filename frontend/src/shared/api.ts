import { z } from "zod";

const ErrorResponseSchema = z.object({
  error: z.object({ code: z.string().optional(), message: z.string() }).optional(),
  detail: z.unknown().optional(),
});

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE || "/api/v1").replace(/\/$/, "");

export const apiBase = API_BASE;

export async function apiResponse(path: string, init: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem("auth_token");
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Не удалось связаться с сервером. Проверьте подключение и повторите запрос.");
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const parsed = ErrorResponseSchema.safeParse(body);
    let message = parsed.success ? parsed.data.error?.message : undefined;
    if (!message && parsed.success && typeof parsed.data.detail === "string") message = parsed.data.detail;
    if (!message) message = response.status >= 500 ? "Ошибка сервера. Попробуйте позже." : `Запрос отклонён (HTTP ${response.status}).`;
    if (response.status === 401) {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
      message = "Сессия завершена. Войдите в систему ещё раз.";
    }
    throw new ApiError(message, response.status);
  }
  return response;
}

export async function readApiJson<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
  const payload: unknown = response.status === 204 ? null : await response.json().catch(() => undefined);
  const result = schema.safeParse(payload);
  if (!result.success) throw new ApiError("Сервер вернул данные в неожиданном формате.");
  return result.data;
}

export async function apiRequest<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  return readApiJson(await apiResponse(path, init), schema);
}

export function queryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  const serialized = search.toString();
  return serialized ? `?${serialized}` : "";
}

export const ApiErrorResponseSchema = ErrorResponseSchema;
