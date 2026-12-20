import ts from "typescript";
import fs from "node:fs";
import assert from "node:assert/strict";
// Compile real handlers in memory; inject provider failures without changing local credentials.
const compile = (s) =>
  ts.transpileModule(s, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
const { createRequire } = await import("node:module");
const require = createRequire(import.meta.url);
const path = await import("node:path");
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file);
  const module = { exports: {} };
  cache.set(file, module);
  new Function(
    "require",
    "exports",
    "module",
    compile(fs.readFileSync(file, "utf8")),
  )(
    (name) =>
      name === "server-only"
        ? {}
        : name.startsWith(".")
          ? load(path.resolve(path.dirname(file), name) + ".ts").exports
          : require(name),
    module.exports,
    module,
  );
  return module;
}
const schema = load("src/lib/validation.ts");
const route = load("src/app/api/generate/route.ts");
const { kitSchema } = schema.exports;
const kit = {
  titles: ["One", "Two", "Three", "Four", "Five"],
  description: "A valid release description.",
  hashtags: [
    "#தமிழ்",
    "#हिन्दी",
    "#Film",
    "#Music",
    "#Drama",
    "#Indie",
    "#Story",
    "#Release",
  ],
  thumbnailHooks: ["One", "Two", "Three"],
};
assert(kitSchema.safeParse(kit).success);
console.log("PASS Tamil/Hindi combining marks in hashtags");
const body = {
  mode: "Film",
  project: "",
  brief: "A quiet film about memory and finding courage.",
  genre: "Drama",
  tone: "Cinematic",
  language: "English",
  audience: "",
};
let count = 0;
const request = () =>
  new Request("http://localhost:3000/api/generate", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": String(++count),
    },
    body: JSON.stringify(body),
  });
const fetchBefore = globalThis.fetch;
const keyBefore = process.env.GROQ_API_KEY;
const modelBefore = process.env.GROQ_MODEL;
try {
  for (const [name, providerStatus, expected] of [
    ["missing key", 0, 503],
    ["invalid key", 401, 503],
    ["provider rate limit", 429, 429],
    ["provider unavailable", 500, 502],
  ]) {
    process.env.GROQ_API_KEY = providerStatus ? "audit-placeholder" : "";
    globalThis.fetch = async () =>
      new Response("{}", { status: providerStatus || 500 });
    const res = await route.exports.POST(request());
    assert.equal(res.status, expected);
    assert(!(await res.text()).includes("audit-placeholder"));
    console.log("PASS " + name);
  }
  process.env.GROQ_API_KEY = "audit-placeholder";
  process.env.GROQ_MODEL = "audit-model";
  for (const [name, impl] of [
    [
      "timeout",
      async () => {
        throw new DOMException("timed out", "TimeoutError");
      },
    ],
    [
      "invalid JSON",
      async (url) =>
        Response.json(
          String(url).endsWith("/models")
            ? { data: [{ id: "audit-model" }] }
            : { choices: [{ message: { content: "not json" } }] },
        ),
    ],
  ]) {
    globalThis.fetch = impl;
    const res = await route.exports.POST(request());
    assert.equal(res.status, 502);
    console.log("PASS " + name);
  }
} finally {
  globalThis.fetch = fetchBefore;
  if (keyBefore === undefined) delete process.env.GROQ_API_KEY;
  else process.env.GROQ_API_KEY = keyBefore;
  if (modelBefore === undefined) delete process.env.GROQ_MODEL;
  else process.env.GROQ_MODEL = modelBefore;
}
