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
