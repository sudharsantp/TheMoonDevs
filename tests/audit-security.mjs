import fs from "node:fs";
const env = fs.readFileSync(".env.local", "utf8");
const key = env
  .match(/^GROQ_API_KEY\s*=\s*(.+)$/m)?.[1]
  ?.trim()
  .replace(/^["']|["']$/g, "");
if (!key) throw Error("No credential available for leak comparison");
const leaks = [];
function scan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = dir + "/" + e.name;
    if (e.isDirectory()) scan(p);
    else if (fs.readFileSync(p).includes(Buffer.from(key))) leaks.push(p);
  }
}
for (const dir of ["src", ".next/static", ".next-dev/static"]) scan(dir);
const html = await (
  await fetch(process.env.AUDIT_BASE_URL || "http://localhost:3000")
).text();
if (html.includes(key)) leaks.push("HTML response");
console.log(
  JSON.stringify({
    credentialLeaks: leaks,
    gitHistoryPresent: fs.existsSync(".git"),
  }),
);
if (leaks.length) process.exitCode = 1;
for (const [name, body, status] of [
  ["invalid", {}, 400],
  ["oversize", { brief: "x".repeat(21000) }, 413],
]) {
  const res = await fetch(
    (process.env.AUDIT_BASE_URL || "http://localhost:3000") + "/api/generate",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  if (res.status !== status) throw Error(name + " status " + res.status);
  if ((await res.text()).includes(key)) throw Error("Credential in response");
  console.log("PASS " + name + " request rejection");
}
