import "server-only";
import { kitSchema } from "../lib/validation";
import type { Brief } from "../lib/types";
import { buildMessages } from "./prompt";
export async function generateWithGroq(input: Brief, section?: "titles" | "description" | "hashtags" | "thumbnailHooks") {
  const started = Date.now();
  const requestId = crypto.randomUUID();
  const log = (category: string, status?: number) => console.error(JSON.stringify({ event: "generation_failure", requestId, category, status, section: section ?? "full", language: input.language, elapsedMs: Date.now() - started }));
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  const key = process.env.GROQ_API_KEY;
  if (!key)
    return fail(
      "Groq API key is missing. Add GROQ_API_KEY to .env.local and restart the server.",
      503,
    );
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  try {
    const headers = {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    };
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(40000),
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          messages: buildMessages(input, section),
          temperature: 0.4,
          max_tokens: section ? 2500 : 5000,
        }),
      },
    );
    if (!response.ok) log("provider_http", response.status);
    if (response.status === 429)
      return fail("Groq rate limit reached. Please retry shortly.", 429);
    if (response.status === 401) return fail("Invalid Groq API key.", 503);
    if (!response.ok)
      return fail(
        "Groq could not generate this kit. Verify your model supports JSON output and retry.",
        502,
      );
    const data = await response.json();
    if (data.choices?.[0]?.finish_reason === "length") { log("truncated_output"); return fail("Generation was cut short. Your existing content is unchanged. Please retry.", 502); }
    const kit = (section ? kitSchema.pick({ [section]: true } as { titles?: true; description?: true; hashtags?: true; thumbnailHooks?: true }) : kitSchema).safeParse(
      JSON.parse(data.choices?.[0]?.message?.content ?? ""),
    );
    if (!kit.success)
      return fail("AI returned an invalid release kit. Please retry.", 502);
    return Response.json(kit.data);
  } catch (e) {
    log(e instanceof SyntaxError ? "invalid_json" : e instanceof Error && /timeout|abort/i.test(e.name) ? "timeout" : "network");
    return fail(
      e instanceof Error && /timeout|abort/i.test(e.name)
        ? "Generation timed out. Please retry."
        : "Generation failed due to a network or invalid AI response. Please retry.",
      502,
    );
  }
}
