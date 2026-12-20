import { briefSchema } from "../../../lib/validation";
import { generateWithGroq } from "../../../server/groq";
export const runtime = "nodejs";
export const maxDuration = 60;
const limits = new Map<string, { count: number; until: number }>();
export async function POST(req: Request) {
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (
    req.headers.get("origin") &&
    req.headers.get("origin") !== new URL(req.url).origin
  )
    return fail("Origin not allowed.", 403);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now();
  for (const [key, v] of limits) if (v.until < now) limits.delete(key);
  const rate = limits.get(ip) ?? { count: 0, until: now + 60000 };
  if (rate.count >= 6)
    return fail("Too many requests. Please retry in a minute.", 429);
  rate.count++;
  limits.set(ip, rate);
  if (Number(req.headers.get("content-length")) > 20000)
    return fail("Request too large.", 413);
  let input;
  try {
    const reader = req.body?.getReader();
    if (!reader) return fail("Missing request.");
    let size = 0;
    const chunks = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 20000) {
        await reader.cancel();
        return fail("Request too large.", 413);
      }
      chunks.push(value);
    }
    const payload = JSON.parse(Buffer.concat(chunks).toString());
    input = briefSchema.parse(typeof payload.brief === "object" ? payload.brief : payload);
    const section = payload.section;
    if (section !== undefined && !["titles", "description", "hashtags", "thumbnailHooks"].includes(section)) return fail("Unknown section.");
    return generateWithGroq(input, section);
  } catch {
    return fail("Check your brief (20–4000 characters) and settings.");
  }
  return generateWithGroq(input);
}
