import { z } from "zod";
import { briefSchema, kitSchema } from "./validation";
import type { Entry } from "./types";
const entrySchema = z.object({
  id: z.string(),
  date: z.string().datetime(),
  brief: briefSchema,
  kit: kitSchema,
});
export function loadHistory(): Entry[] {
  const data: unknown = JSON.parse(
    localStorage.getItem("moondraft-history") || "[]",
  );
  if (!Array.isArray(data)) return [];
  return data
    .flatMap((entry) => {
      const parsed = entrySchema.safeParse(entry);
      return parsed.success ? [parsed.data] : [];
    })
    .slice(0, 20);
}
export function storeHistory(entries: Entry[]) {
  localStorage.setItem(
    "moondraft-history",
    JSON.stringify(entries.slice(0, 20)),
  );
}
