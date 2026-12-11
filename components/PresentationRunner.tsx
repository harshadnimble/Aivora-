"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, FileDown, FileText, Loader2, Presentation, Sparkles, Upload, X } from "lucide-react";

type Result = { presentationUrl: string; editUrl: string; format: "pptx" | "pdf" };
const TYPES = ["Business Presentation", "Startup Pitch Deck", "Marketing Strategy", "Educational Presentation", "Company Profile", "Financial Report", "Social Media Strategy", "Product Launch", "Sales Presentation", "Portfolio Presentation", "Case Study", "Project Proposal"];
const LANGUAGES = ["English", "Spanish", "French", "German", "Hindi", "Portuguese", "Japanese", "Chinese", "Arabic"];

export default function PresentationRunner() {
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("");
  const [slides, setSlides] = useState("10");
  const [template, setTemplate] = useState("general");
  const [tone, setTone] = useState("professional");
  const [language, setLanguage] = useState("English");
  const [purpose, setPurpose] = useState(TYPES[0]);
  const [ratio, setRatio] = useState("16:9");
  const [format, setFormat] = useState<"pptx" | "pdf">("pptx");
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function generate() {
    setError(""); setResult(null); setLoading(true);
    try {
      const form = new FormData();
      form.set("topic", topic); form.set("audience", audience); form.set("slides", slides);
      form.set("template", template); form.set("tone", tone); form.set("language", language);
      form.set("purpose", purpose); form.set("ratio", ratio); form.set("format", format);
      files.forEach((file) => form.append("files", file));
      const response = await fetch("/api/presentation", { method: "POST", body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not generate the presentation.");
      setResult(data as Result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error. Please try again.");
    } finally { setLoading(false); }
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const accepted = Array.from(list);
    setFiles((current) => [...current, ...accepted].slice(0, 5));
  }
  const selectClass = "field w-full px-3.5 py-2.5 text-sm";
  const labelClass = "mb-1.5 block text-sm font-medium text-[var(--ink)]";
  const deckTitle = topic.trim() || files[0]?.name.replace(/\.[^.]+$/, "") || "Reference document presentation";

  return (
    <section className="presentation-maker animate-fade-up">
      <div className="presentation-heading" data-enter>
        <div className="maker-kicker"><span className="maker-dot" /> PRESENTATION STUDIO</div>
        <h2>Create Stunning Presentations<br className="hidden sm:block" /> with AI</h2>
        <p>Turn your ideas into professional presentations in seconds.</p>
      </div>

      <div className="maker-layout">
        <div className="maker-form card">
          <div className="maker-section-title"><span className="maker-step">01</span><div><h3>Start with an idea</h3><p>Give your presentation a clear direction.</p></div></div>
          <div className="maker-field">
            <label htmlFor="presentation-topic" className={labelClass}>Topic or prompt <span className="maker-optional">Optional when you upload a source file</span></label>
            <textarea id="presentation-topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. A launch plan for our new solar-powered home battery" rows={4} maxLength={5000} className="field w-full resize-y px-3.5 py-3 text-sm" />
          </div>
          <div className="maker-field">
            <label htmlFor="presentation-purpose" className={labelClass}>Presentation type</label>
            <select id="presentation-purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} className={selectClass}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          <div className="maker-field">
            <label htmlFor="presentation-audience" className={labelClass}>Audience and key points</label>
            <textarea id="presentation-audience" value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Who will see it? What should they understand or do? Include facts you want covered." rows={3} maxLength={4000} className="field w-full resize-y px-3.5 py-2.5 text-sm" />
          </div>

          <div className="maker-divider" />
          <div className="maker-section-title maker-section-small"><span className="maker-step">02</span><div><h3>Shape the deck</h3><p>Set the details to fit your audience.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="presentation-slides" className={labelClass}>Slides</label><select id="presentation-slides" value={slides} onChange={(e) => setSlides(e.target.value)} className={selectClass}>{[5, 10, 15, 20, 25].map((n) => <option key={n} value={n}>{n} slides</option>)}</select></div>
            <div><label htmlFor="presentation-language" className={labelClass}>Language</label><select id="presentation-language" value={language} onChange={(e) => setLanguage(e.target.value)} className={selectClass}>{LANGUAGES.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div><label htmlFor="presentation-tone" className={labelClass}>Tone</label><select id="presentation-tone" value={tone} onChange={(e) => setTone(e.target.value)} className={selectClass}><option value="professional">Professional</option><option value="educational">Educational</option><option value="casual">Friendly</option><option value="sales_pitch">Persuasive</option><option value="funny">Playful</option></select></div>
            <div><label htmlFor="presentation-template" className={labelClass}>Design theme</label><select id="presentation-template" value={template} onChange={(e) => setTemplate(e.target.value)} className={selectClass}><option value="general">General</option><option value="modern">Modern</option><option value="executive">Executive</option><option value="standard">Standard</option></select></div>
          </div>
          <div className="maker-field maker-field-last">
            <span className={labelClass}>Slide format</span>
            <div className="maker-options">
              {["16:9", "4:3"].map((value) => <button key={value} type="button" onClick={() => setRatio(value)} aria-pressed={ratio === value} className={`maker-choice ${ratio === value ? "is-selected" : ""}`}><span className={`ratio-icon ratio-${value.replace(":", "-")}`} />{value}</button>)}
            </div>
          </div>
          <div className="maker-field">
            <span className={labelClass}>Reference files <span className="maker-optional">Optional · up to 5 files, 20 MB each</span></span>
            <input ref={fileRef} type="file" accept=".pdf,.docx,.pptx,.txt" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.currentTarget.value = ""; }} />
            <button type="button" className="maker-upload" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /><span>Add PDF, DOCX, PPTX or TXT</span></button>
            {files.length > 0 && <ul className="maker-files">{files.map((file, i) => <li key={`${file.name}-${i}`}><FileText className="h-4 w-4" /><span>{file.name}</span><button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((all) => all.filter((_, index) => index !== i))}><X className="h-4 w-4" /></button></li>)}</ul>}
          </div>
          <div className="maker-field">
            <span className={labelClass}>Download format</span>
            <div className="maker-options">
              {(["pptx", "pdf"] as const).map((value) => <button key={value} type="button" onClick={() => setFormat(value)} aria-pressed={format === value} className={`maker-choice ${format === value ? "is-selected" : ""}`}>{value === "pptx" ? "PowerPoint" : "PDF"}<span className="maker-file-ext">.{value}</span></button>)}
            </div>
          </div>
          <button onClick={generate} disabled={loading || (!topic.trim() && files.length === 0)} className="btn-ink maker-generate">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating with Presenton…</> : <><Sparkles className="h-4 w-4" /> Generate presentation <span className="maker-button-arrow">↗</span></>}
          </button>
          <p className="maker-provider-note">Generation runs through your site’s configured Presenton service.</p>
          {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{error}</p>}
        </div>

        <aside className={`maker-preview ${result ? "has-result" : ""}`}>
          {result ? <>
            <div className="preview-top"><span className="maker-kicker"><span className="maker-dot" /> READY TO OPEN</span><span className="preview-slide-count">{slides} slides</span></div>
            <div className="preview-ready-card"><span className="preview-ready-icon"><Presentation size={25} /></span><span className="preview-cover-label">{purpose.toUpperCase()}</span><h3>{deckTitle}</h3><div className="preview-ready-meta"><span>{slides} slides</span><span>{language}</span><span>{ratio}</span></div></div>
            <div className="preview-result-copy"><h3>Your deck is ready</h3><p>Open it in Presenton to preview and edit slides. Download an editable PowerPoint or PDF.</p></div>
            <div className="preview-actions">
              <a href={result.presentationUrl} className="btn-ink maker-download"><FileDown className="h-4 w-4" /> Download {result.format.toUpperCase()}</a>
              <a href={result.editUrl} target="_blank" rel="noreferrer" className="maker-edit">Edit slides in Presenton <ArrowUpRight className="h-4 w-4" /></a>
            </div>
          </> : <>
            <div className="preview-top"><span className="maker-kicker">YOUR WORKSPACE</span><span className="preview-slide-count">READY WHEN YOU ARE</span></div>
            <div className="preview-paper preview-empty">
              <div className="preview-paper-top"><span>AI PRESENTATION</span><span>{ratio}</span></div>
              <div className="preview-empty-art"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-core"><Sparkles size={25} /></div><div className="art-line line-one" /><div className="art-line line-two" /></div>
              <div className="preview-paper-bottom"><span>YOUR IDEAS, IN FOCUS</span><span>— / {slides}</span></div>
            </div>
            <div className="preview-explainer"><h3>Your next big idea<br />starts here.</h3><p>Set your direction and Presenton will build a complete, editable deck with thoughtful layouts.</p><div className="maker-capabilities"><span>Editable PowerPoint</span><span>AI-generated layouts</span><span>PDF export</span></div></div>
          </>}
          <div className="maker-status"><span className="maker-status-mark"><Presentation size={15} /></span><span>Powered by <strong>Presenton</strong></span><span className="status-license">OPEN SOURCE</span></div>
        </aside>
      </div>
    </section>
  );
}
