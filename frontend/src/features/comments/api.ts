import { z } from "zod";
import { apiRequest, queryString } from "../../shared/api";

const CategorySchema = z.object({ id: z.string().min(1), name: z.string().min(1) });
const ObservationSchema = z.object({
  id: z.string().min(1),
  group_id: z.string().min(1),
  lesson_date: z.iso.date(),
  subject: z.string().min(1),
  category_id: z.string().min(1),
  comment: z.string().nullish(),
});

export type ObservationInput = Omit<z.infer<typeof ObservationSchema>, "id">;

export const observationsApi = {
  categories: (signal?: AbortSignal) => apiRequest("/observations/categories", z.array(CategorySchema), { signal }),
  list: (groupId: string, signal?: AbortSignal) => apiRequest(
    `/observations${queryString({ group_id: groupId })}`, z.array(ObservationSchema), { signal },
  ),
  create: (observation: ObservationInput) => apiRequest("/observations", ObservationSchema, {
    method: "POST",
    body: JSON.stringify(observation),
  }),
};
