"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  History,
  Menu,
  X,
  Film,
  Music,
  Sparkles,
  Copy,
  Download,
} from "lucide-react";
import Overlay from "../components/overlay";
import AutoTextarea from "../components/auto-textarea";
import ReleasePreview from "./release-preview";
import Logo from "../components/logo";
import ThemeToggle from "./theme-toggle";
import { loadHistory, storeHistory } from "../lib/history";
import { generateReleaseKit, regenerateSection } from "../lib/generation";
import { briefSchema } from "../lib/validation";
import type { Brief, Kit, Entry } from "../lib/types";
const initial: Brief = {
  mode: "Film",
  project: "",
  brief: "",
  genre: "Drama",
  tone: "Cinematic",
  language: "English",
  audience: "",
};

const genres = {
  Film: ["Drama", "Sci-fi", "Thriller", "Animation", "Documentary"],
  Music: ["Indie pop", "Electronic", "Hip-hop", "Ambient", "Classical"],
};
export default function Home() {
  const [form, setForm] = useState<Brief>(initial),
    [kit, setKit] = useState<Kit | null>(null),
    [selected, setSelected] = useState(0),
    [busy, setBusy] = useState(false),
    [sectionBusy, setSectionBusy] = useState<string | null>(null),
    [sectionError, setSectionError] = useState<Record<string, string>>({}),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [history, setHistory] = useState<Entry[]>([]),
    [panel, setPanel] = useState<"history" | "about" | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const [previewVersion, setPreviewVersion] = useState(0);
  const lock = useRef(false);
  useEffect(() => {
    try {
      setHistory(loadHistory());
    } catch {
      setNotice("Saved history could not be loaded.");
    }
  }, []);

  function save(entries: Entry[]) {
    setHistory(entries);
    try {
      storeHistory(entries);
    } catch {
      setNotice(
        "Browser storage is unavailable. Your kit is still ready to export.",
      );
    }
  }
  function field<K extends keyof Brief>(key: K, value: Brief[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  async function generate() {
    if (lock.current || sectionBusy) return;
    const parsed = briefSchema.safeParse(form);
    if (!parsed.success) {
      setError(
        "Please write a creative brief between 20 and 4,000 characters.",
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await generateReleaseKit(form);
      setKit(result);
      setPreviewVersion(v => v + 1);
      setSelected(0);
      save(
        [
          {
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            brief: { ...form },
            kit: result,
          },
          ...history,
        ].slice(0, 20),
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Network failure. Please retry.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function regenerate(section: "titles" | "description" | "hashtags" | "thumbnailHooks") {
    if (!kit || lock.current) return;
    lock.current = true;
    setSectionBusy(section);
    setSectionError((old) => ({ ...old, [section]: "" }));
    try {
      const before = kit[section];
      const fresh = await regenerateSection(form, section);
      setKit((current) => current && current[section] === before ? { ...current, [section]: fresh[section] } as Kit : current);
    } catch (e) {
      setSectionError((old) => ({ ...old, [section]: e instanceof Error ? e.message : "Could not regenerate this section." }));
    } finally { lock.current = false; setSectionBusy(null); }
  }
  function sectionControl(section: "titles" | "description" | "hashtags" | "thumbnailHooks", label: string) {
    return <div aria-busy={sectionBusy === section}><button disabled={busy || !!sectionBusy} onClick={() => void regenerate(section)}>{sectionBusy === section ? "Regenerating " + label + "..." : (sectionError[section] ? "Retry " : "Regenerate ") + label}</button>{sectionError[section] && <p role="alert" className="error">{sectionError[section]}</p>}</div>;
  }
  const full = kit
    ? `${kit.titles[selected]}\n\n${kit.description}\n\n${kit.hashtags.join(" ")}\n\nTITLE OPTIONS\n${kit.titles.join("\n")}\n\nTHUMBNAIL TEXT\n${kit.thumbnailHooks.join("\n")}`
    : "";
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied to clipboard.");
    } catch {
      setNotice("Clipboard unavailable. Select and copy the text manually.");
    }
  }
  function exportTxt() {
    const url = URL.createObjectURL(
      new Blob([full], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "themoondevs-release-kit.txt";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Release kit exported.");
  }
  function example() {
    setForm({
      ...form,
      project: form.mode === "Film" ? "The last light" : "After the rain",
      brief:
        form.mode === "Film"
          ? "A lonely lighthouse keeper discovers a mysterious signal from a ship that vanished decades ago. A quiet short film about memory, grief and finding the courage to let go."
          : "An uplifting indie-pop song about walking through a city after the rain, leaving heartbreak behind and finding joy in small everyday moments.",
    });
  }
  return (
    <>
      <header className="site-header" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setMenuOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape" && menuOpen) { setMenuOpen(false); menuToggle.current?.focus(); } }}>
        <Logo />
        <ThemeToggle />
        <button ref={menuToggle} className="menu-toggle" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
        <nav id="site-navigation" aria-label="Main navigation" className={menuOpen ? "site-nav is-open" : "site-nav"} onClick={() => { setMenuOpen(false); if (menuOpen) menuToggle.current?.focus({ preventScroll: true }); }}>
          <a href="#workspace">Workspace</a>
          <button disabled={!!sectionBusy} onClick={() => setPanel("history")}>
            <History size={16} /> History
          </button>
          <button onClick={() => setPanel("about")}>About</button>
        </nav>
      </header>
      <main id="workspace">
        <div className="intro">
          <p className="eyebrow">FROM IDEA TO RELEASE</p>
          <h1>
            Every great story deserves
            <br />
            <span>a great release.</span>
          </h1>
          <p>Turn your creative brief into publish-ready YouTube content.</p>
        </div>
        <div className="workspace">
          <section className="brief panel">
            <div className="sectionTitle">
              <h2>Creative brief</h2>
              <span>Your vision, in a few words.</span>
            </div>
            <div className="modes">
              {(["Film", "Music"] as const).map((mode) => (
                <button
                  aria-pressed={form.mode === mode}
                  className={form.mode === mode ? "active" : ""}
                  key={mode}
                  disabled={busy || !!sectionBusy}
                  onClick={() => {
                    if (mode !== form.mode) { setKit(null); setSelected(0); setPreviewVersion(v => v + 1); }
                    setForm({ ...form, mode, genre: genres[mode][0] });
                  }}
                >
                  {mode === "Film" ? <Film size={18} /> : <Music size={18} />}{" "}
                  {mode}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void generate();
              }}
            >
              <label>
                Project name <small>Optional</small>
                <input
                  maxLength={120}
                  value={form.project}
                  placeholder="Give your next release a name"
                  onChange={(e) => field("project", e.target.value)}
                />
              </label>
              <label>
                What are you creating?
                <textarea
                  required
                  minLength={20}
                  maxLength={4000}
                  rows={6}
                  value={form.brief}
                  placeholder="Tell us the story, the mood, and what makes it yours…"
                  onChange={(e) => field("brief", e.target.value)}
                />
              </label>
              <div className="between">
                <small>{form.brief.length} / 4,000</small>
                <button type="button" className="textButton" onClick={example}>
                  Try an example
                </button>
              </div>
              <div className="fields">
                <label>
                  Genre
                  <select
                    value={form.genre}
                    onChange={(e) => field("genre", e.target.value)}
                  >
                    {genres[form.mode].map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Tone
                  <select
                    value={form.tone}
                    onChange={(e) =>
                      field("tone", e.target.value as Brief["tone"])
                    }
                  >
                    {[
                      "Cinematic",
                      "Emotional",
                      "Energetic",
                      "Mysterious",
                      "Minimal",
                      "Anime-inspired",
                    ].map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Language
                <select
                  value={form.language}
                  onChange={(e) =>
                    field("language", e.target.value as Brief["language"])
                  }
                >
                  {["English", "Tamil", "Hindi", "Japanese"].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
              <label>
                Target audience <small>Optional</small>
                <input
                  maxLength={200}
                  value={form.audience}
                  placeholder="e.g. independent cinema lovers"
                  onChange={(e) => field("audience", e.target.value)}
                />
              </label>
              <button className="primary" disabled={busy} type="submit">
                <Sparkles size={18} />
                {busy ? "Crafting your release…" : "Generate release kit"}
              </button>
              <button
                type="button"
                className="clear"
                disabled={busy}
                onClick={() => {
                  setForm(initial);
                  setError("");
                }}
              >
                Clear form
              </button>
            </form>
          </section>
          <section className="output panel" aria-busy={busy}>
            <div className="sectionTitle">
              <h2>Release kit</h2>
              <span>Made for your next premiere.</span>
            </div>
            {error && (
              <div className="error" role="alert">
                {error}
                <button disabled={busy} onClick={generate}>
                  Retry
                </button>
              </div>
            )}
            {busy ? (
              <div aria-label="Generating release kit" className="skeleton">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} />
                ))}
              </div>
            ) : kit ? (
              <>
                <div className="toolbar">
                  <button onClick={() => copy(full)}>
                    <Copy size={15} /> Copy all
                  </button>
                  <button onClick={exportTxt}>
                    <Download size={15} /> Export TXT
                  </button>
                  <button onClick={generate}>Regenerate</button>
                </div>
                <h3>Find your opening line</h3>{sectionControl("titles", "titles")}
                {kit.titles.map((title, i) => (
                  <div className="titleRow" key={i}>
                    <input
                      aria-label={`Select title ${i + 1}`}
                      type="radio"
                      name="title"
                      checked={selected === i}
                      onChange={() => setSelected(i)}
                    />
                    <AutoTextarea
                      className="titleInput"
                      rows={1}
                      aria-label={`Title ${i + 1}`}
                      maxLength={100}
                      value={title}
                      onChange={(e) =>
                        setKit({
                          ...kit,
                          titles: kit.titles.map((t, j) =>
                            j === i ? e.target.value : t,
                          ),
                        })
                      }
                    />
                    <small>{title.length}/100</small>
                    <button
                      aria-label={`Copy title ${i + 1}`}
                      onClick={() => copy(title)}
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                ))}
                <div className="between">
                  <h3>Description</h3>{sectionControl("description", "description")}
                  <button onClick={() => copy(kit.description)}>Copy</button>
                </div>
                <AutoTextarea
                  className="descriptionInput"
                  aria-label="Description"
                  rows={4}
                  maxLength={5000}
                  value={kit.description}
                  onChange={(e) =>
                    setKit({ ...kit, description: e.target.value })
                  }
                />
                <div className="between">
                  <h3>Hashtags</h3>{sectionControl("hashtags", "hashtags")}
                  <button onClick={() => copy(kit.hashtags.join(" "))}>
                    Copy
                  </button>
                </div>
                <AutoTextarea
                  className="hashtagsInput"
                  aria-label="Hashtags"
                  rows={2}
                  value={kit.hashtags.join(" ")}
                  onChange={(e) =>
                    setKit({ ...kit, hashtags: e.target.value.split(" ") })
                  }
                />
                <div className="between">
                  <h3>Thumbnail text</h3>{sectionControl("thumbnailHooks", "thumbnail text")}
                  <button onClick={() => copy(kit.thumbnailHooks.join("\n"))}>
                    Copy
                  </button>
                </div>
                {kit.thumbnailHooks.map((hook, i) => (
                  <input
                    className="hook"
                    key={i}
                    aria-label={`Thumbnail text ${i + 1}`}
                    maxLength={80}
                    value={hook}
                    onChange={(e) =>
                      setKit({
                        ...kit,
                        thumbnailHooks: kit.thumbnailHooks.map((h, j) =>
                          j === i ? e.target.value : h,
                        ),
                      })
                    }
                  />
                ))}
                <ReleasePreview key={previewVersion} brief={form} kit={kit} selected={selected} />
              </>
            ) : (
              <div className="empty">
                <div className="orbit">
                  <Image src="/brand/themoondevs.svg" width={48} height={48} alt="" />
                </div>
                <h2>Your next release starts here.</h2>
                <p>
                  Bring the idea. We’ll help find the words
                  <br />
                  that make people press play.
                </p>
                <div className="deliverables">
                  <span>
                    05 <b>Title directions</b>
                  </span>
                  <span>
                    01 <b>Ready-to-edit description</b>
                  </span>
                  <span>
                    # <b>Hashtags & thumbnail hooks</b>
                  </span>
                </div>
              </div>
            )}
          </section>
        </div>
        <footer>
          <span>Independent hiring challenge project; not affiliated with or endorsed by The Moon Devs.</span>
        </footer>
      </main>
      <div role="status" className="notice">
        {notice && <button onClick={() => setNotice("")}>{notice} ×</button>}
      </div>
      {panel && (
        <Overlay kind={panel} onClose={() => setPanel(null)}>
          {panel === "about" ? (
            <p>
              TheMoonDevs helps filmmakers and musicians turn creative briefs into
              YouTube release kits using Groq AI. Built independently for The
              Moon Devs hiring challenge; not officially endorsed. Briefs are
              sent to Groq, and history stays in this browser. Always review
              AI-generated content before publishing.
            </p>
          ) : (
            <>
              <p>
                Your most recent 20 generations, stored on this device. Edits
                are not saved automatically.
              </p>
              {history.length === 0 && (
                <p>No releases yet. Your first idea is waiting.</p>
              )}
              {history.map((entry) => (
                <article key={entry.id}>
                  <h3>
                    {entry.brief.project || entry.brief.mode + " release"}
                  </h3>
                  <small>
                    <time dateTime={entry.date}>
                      {new Date(entry.date).toLocaleString()}
                    </time>{" "}
                    · {entry.brief.language}
                  </small>
                  <p className="history-preview">{entry.brief.brief}</p>
                  <button
                    onClick={() => {
                      setForm(entry.brief);
                      setKit(entry.kit);
                      setPreviewVersion(v => v + 1);
                      setSelected(0);
                      setPanel(null);
                    }}
                  >
                    Restore
                  </button>
                  <button
                    onClick={() =>
                      save(history.filter((e) => e.id !== entry.id))
                    }
                  >
                    Delete
                  </button>
                </article>
              ))}
              {history.length > 0 && (
                <button
                  onClick={() => {
                    if (confirm("Permanently clear all saved history?"))
                      save([]);
                  }}
                >
                  Clear history
                </button>
              )}
            </>
          )}
        </Overlay>
      )}
    </>
  );
}


