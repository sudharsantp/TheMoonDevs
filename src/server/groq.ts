import "server-only";
import { kitSchema } from "../lib/validation";
import type { Brief } from "../lib/types";
import { buildMessages } from "./prompt";
export async function generateWithGroq(input: Brief) {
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
    const models = await fetch("https://api.groq.com/openai/v1/models", {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (models.status === 401)
      return fail(
        "Invalid Groq API key. Check your server configuration.",
        503,
      );
    if (models.status === 429)
      return fail("Groq rate limit reached. Please retry shortly.", 429);
    if (!models.ok)
      return fail("Unable to verify the Groq model. Please retry.", 502);
    const catalog = await models.json();
    if (!catalog.data?.some((m: { id: string }) => m.id === model))
      return fail(
        "Configured Groq model is unavailable. Set GROQ_MODEL to a supported model.",
        503,
      );
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(40000),
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          messages: buildMessages(input),
        }),
      },
    );
    if (response.status === 429)
      return fail("Groq rate limit reached. Please retry shortly.", 429);
    if (response.status === 401) return fail("Invalid Groq API key.", 503);
    if (!response.ok)
      return fail(
        "Groq could not generate this kit. Verify your model supports JSON output and retry.",
        502,
      );
    const data = await response.json();
    const kit = kitSchema.safeParse(
      JSON.parse(data.choices?.[0]?.message?.content ?? ""),
    );
    if (!kit.success)
      return fail("AI returned an invalid release kit. Please retry.", 502);
    return Response.json(kit.data);
  } catch (e) {
    return fail(
      e instanceof Error && /timeout|abort/i.test(e.name)
        ? "Generation timed out. Please retry."
        : "Generation failed due to a network or invalid AI response. Please retry.",
      502,
    );
  }
}
