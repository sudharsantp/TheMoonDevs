import { kitSchema } from "./validation";
import type { Brief } from "./types";
export async function generateReleaseKit(brief: Brief) {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(brief),
    signal: AbortSignal.timeout(55000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Generation failed.");
  return kitSchema.parse(data);
}
export async function regenerateSection(brief: Brief, section: "titles" | "description" | "hashtags" | "thumbnailHooks") {
  const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brief, section }), signal: AbortSignal.timeout(55000) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Generation failed.");
  const parsed = kitSchema.pick({ [section]: true } as { titles?: true; description?: true; hashtags?: true; thumbnailHooks?: true }).safeParse(data);
  if (!parsed.success || !(section in parsed.data)) throw new Error("AI returned an invalid section. Please retry.");
  return parsed.data;
}
