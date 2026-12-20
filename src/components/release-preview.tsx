"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Film, Music, Upload, Check } from "lucide-react";
import type { Brief, Kit } from "../lib/types";
export default function ReleasePreview({ brief, kit, selected }: { brief: Brief; kit: Kit; selected: number }) {
  const [hook, setHook] = useState(0);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [thumbnail, setThumbnail] = useState("");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  useEffect(() => () => { if (thumbnail) URL.revokeObjectURL(thumbnail); }, [thumbnail]);
  useEffect(() => () => { request.current++; }, []);
  async function choose(file?: File) {
    if (!file) return;
    const token = ++request.current;
    setError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setError("Choose a PNG, JPEG or WebP image."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("Choose an image smaller than 10 MB."); return; }
    const url = URL.createObjectURL(file);
    const probe = new window.Image();
    probe.src = url;
    try {
      await probe.decode();
      if (token !== request.current) { URL.revokeObjectURL(url); return; }
      if (probe.width * probe.height > 40000000) throw new Error("Image dimensions too large.");
      setThumbnail(url);
    } catch {
      URL.revokeObjectURL(url);
      if (token === request.current) setError("This image cannot be displayed. Choose a valid image under 40 megapixels.");
    }
  }
  const tags = [...new Set(kit.hashtags.filter(Boolean))];
  const Icon = brief.mode === "Film" ? Film : Music;
  return <section className="release-preview" aria-label={brief.mode + " release preview"}>
    <div className="between"><h3>Release preview</h3><small>{brief.mode} · {brief.genre}</small></div>
    <article className="release-card">
    <div className={"release-thumbnail " + (brief.mode === "Film" ? "film-thumbnail" : "music-thumbnail")} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void choose(e.dataTransfer.files[0]); }}>
      {thumbnail ? <Image src={thumbnail} unoptimized fill sizes="(max-width: 767px) 100vw, 600px" style={{objectFit:"contain"}} alt="Custom release thumbnail" /> : <><Icon size={36} aria-hidden="true" /><strong>{kit.thumbnailHooks[hook] || kit.thumbnailHooks[0]}</strong><span>{brief.genre} · {brief.tone}</span></>}
    <div className="thumbnail-controls">
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
      <button onClick={() => input.current?.click()}><Upload size={15} />{thumbnail ? "Replace thumbnail" : "Upload thumbnail"}</button>
      {thumbnail && <button onClick={() => { request.current++; setThumbnail(""); setError(""); }}>Remove thumbnail</button>}

    </div>
    </div>
    <div className="release-card-body">

    <h3 className="release-title">{kit.titles[selected]}</h3>
    <div className="release-channel"><Image src="/brand/themoondevs.svg" width={32} height={32} alt="" /><strong>The Moon Devs</strong></div>
    <div className="release-description"><p className={expanded ? "" : "release-description-collapsed"}>{kit.description}</p><button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : "Show more"}</button></div>
    <p className="release-selected-tags">{tags.filter(tag => !excluded.includes(tag)).join(" ")}</p>
    </div></article>
    <div className="release-configuration">
      <h3>Preview settings</h3>
      <small>Drop an image on the thumbnail. PNG, JPEG, WebP. Up to 10 MB. Local only.</small>
      {error && <p className="error" role="alert">{error}</p>}
      <label>Preview thumbnail hook<select value={hook} onChange={e => setHook(Number(e.target.value))}>{kit.thumbnailHooks.map((text,i) => <option key={i} value={i}>{text}</option>)}</select></label>
      <fieldset className="release-tags"><legend>Hashtags to display</legend>{tags.map(tag => <button type="button" key={tag} aria-pressed={!excluded.includes(tag)} onClick={() => setExcluded(old => old.includes(tag) ? old.filter(t => t !== tag) : [...old,tag])}>{!excluded.includes(tag) && <Check size={13} aria-hidden="true" />}{tag}</button>)}</fieldset>
    </div>
    <small>Preview only · Review before publishing</small>
  </section>;
}
