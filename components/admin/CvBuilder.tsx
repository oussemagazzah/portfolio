"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveCv, setPublicCv } from "@/app/admin/actions";
import CvDocument from "@/components/cv/CvDocument";
import {
  builtinSections,
  defaultCvSettings,
  marginSizes,
  mmToPx,
  paperSizes,
  type CvContactField,
  type CvData,
  type CvEntry,
  type CvFont,
  type CvLinkStyle,
  type CvMargins,
  type CvOverride,
  type CvPaper,
  type CvRecord,
  type CvSettings,
  type CvTemplate,
} from "@/lib/cv";
import { ACTION_VERBS, analyzeCv, matchKeywords, type AtsCheck } from "@/lib/cv-ats";
import { cvToText, normalizeLink, resolveCv } from "@/lib/cv-resolve";

type Tab = "design" | "content" | "sections" | "items" | "ats";
type Update = (patch: Partial<CvSettings>) => void;

const templates: { id: CvTemplate; label: string; hint: string }[] = [
  { id: "ats", label: "ATS", hint: "Plain & safest for job portals" },
  { id: "classic", label: "Classic", hint: "Single column with accent color" },
  { id: "sidebar", label: "Sidebar", hint: "Two columns, best for emailing" },
  { id: "minimal", label: "Minimal", hint: "Centered, elegant" },
];

const accents = ["#1f4e79", "#0f766e", "#7c3aed", "#b91c1c", "#c2410c", "#a16207", "#334155", "#111827"];

const fonts: { id: CvFont; label: string }[] = [
  { id: "inter", label: "Inter — modern sans" },
  { id: "arial", label: "Arial — classic, ATS-safe" },
  { id: "lato", label: "Lato — friendly sans" },
  { id: "georgia", label: "Georgia — classic serif" },
  { id: "merriweather", label: "Merriweather — serif" },
  { id: "roboto-slab", label: "Roboto Slab — slab serif" },
];

const contactFields: { id: CvContactField; label: string }[] = [
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "location", label: "Location" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "github", label: "GitHub" },
  { id: "website", label: "Website / portfolio" },
];

const linkStyles: { id: CvLinkStyle; label: string }[] = [
  { id: "icon", label: "Icon" },
  { id: "text", label: "Text URL" },
  { id: "none", label: "Hidden" },
];

const uid = () => Math.random().toString(36).slice(2, 10);

export default function CvBuilder({ data, cv, siteUrl }: { data: CvData; cv: CvRecord; siteUrl: string }) {
  const [settings, setSettings] = useState(cv.settings);
  const [name, setName] = useState(cv.name);
  const [saved, setSaved] = useState({ settings: cv.settings, name: cv.name });
  const [isPublic, setIsPublic] = useState(cv.is_public);
  const [tab, setTab] = useState<Tab>("design");
  const [status, setStatus] = useState<{ error?: string; ok?: boolean; note?: string }>({});
  const [pages, setPages] = useState(1);
  const [pending, startTransition] = useTransition();
  const dirty = name !== saved.name || JSON.stringify(settings) !== JSON.stringify(saved.settings);

  const update: Update = (patch) => {
    setSettings((s) => ({ ...s, ...patch }));
    setStatus({});
  };

  const resolved = useMemo(() => resolveCv(data, settings), [data, settings]);
  const knownSkills = useMemo(() => [...data.skills.flatMap((g) => g.skills), ...settings.keywords], [data.skills, settings.keywords]);
  const match = useMemo(() => matchKeywords(settings.jobDescription, resolved, knownSkills), [settings.jobDescription, resolved, knownSkills]);
  const ats = useMemo(() => analyzeCv(resolved, settings, pages, match), [resolved, settings, pages, match]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Ctrl/Cmd+S saves.
  const saveRef = useRef<() => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function save(then?: () => void) {
    startTransition(async () => {
      const result = await saveCv(cv.id, name, settings);
      setStatus(result);
      if (result.ok) {
        setSaved({ settings, name });
        then?.();
      }
    });
  }
  saveRef.current = () => dirty && save();

  function downloadPdf() {
    // Open the window synchronously so popup blockers allow it, then point it at the print page.
    const win = window.open("about:blank", "_blank");
    const go = () => {
      if (win) win.location.href = `/admin/cv/${cv.id}/print?auto=1`;
    };
    if (dirty) save(go);
    else go();
  }

  function downloadText() {
    const blob = new Blob([cvToText(resolved)], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${data.profile.name.replace(/\s+/g, "_")}_CV.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(cvToText(resolved));
      setStatus({ note: "Copied as plain text" });
    } catch {
      setStatus({ error: "Couldn't access the clipboard — use Download .txt instead." });
    }
  }

  function togglePublic(next: boolean) {
    startTransition(async () => {
      const result = await setPublicCv(cv.id, next);
      if (result.ok) setIsPublic(next);
      setStatus(result.ok ? { note: next ? "Published at /cv" : "Unpublished" } : result);
    });
  }

  const tabs: { id: Tab; label: React.ReactNode }[] = [
    { id: "design", label: "Design" },
    { id: "content", label: "Content" },
    { id: "sections", label: "Sections" },
    { id: "items", label: "Items" },
    {
      id: "ats",
      label: (
        <>
          ATS <span className={`cvb-score-pill ${scoreClass(ats.score)}`}>{ats.score}</span>
        </>
      ),
    },
  ];

  return (
    <div className="cvb">
      <div className="cvb-toolbar">
        <div className="cvb-title">
          <Link href="/admin/cv" className="a-muted-link">
            ← All CVs
          </Link>
          <input
            className="cvb-name"
            value={name}
            aria-label="CV name"
            onChange={(e) => {
              setName(e.target.value);
              setStatus({});
            }}
          />
          <label className="a-check cvb-public">
            <input type="checkbox" checked={isPublic} disabled={pending} onChange={(e) => togglePublic(e.target.checked)} />
            Public at{" "}
            {isPublic ? (
              <a href="/cv" target="_blank" rel="noreferrer">
                /cv
              </a>
            ) : (
              <code>/cv</code>
            )}
          </label>
        </div>
        <div className="cvb-toolbar-actions">
          {status.error && <span className="a-hint a-hint-error cvb-status">{status.error}</span>}
          {status.note && <span className="a-hint cvb-status cvb-saved">{status.note}</span>}
          {status.ok && !dirty && !status.note && <span className="a-hint cvb-status cvb-saved">Saved ✓</span>}
          {dirty && !pending && <span className="a-hint cvb-status">Unsaved changes</span>}
          <div className="cvb-menu">
            <button className="a-btn" onClick={copyText} title="Copy as plain text for application forms">
              <i className="fas fa-copy"></i> Copy text
            </button>
            <button className="a-btn" onClick={downloadText} title="Plain-text version">
              .txt
            </button>
          </div>
          <button className="a-btn" onClick={downloadPdf} disabled={pending}>
            <i className="fas fa-file-pdf"></i> PDF
          </button>
          <button className="a-btn a-btn-primary" onClick={() => save()} disabled={pending || !dirty} title="Ctrl+S">
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      <div className="cvb-layout">
        <div className="cvb-editor">
          <div className="cvb-tabs" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "active" : ""} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === "design" && <DesignTab settings={settings} update={update} siteUrl={siteUrl} isPublic={isPublic} />}
          {tab === "content" && <ContentTab settings={settings} update={update} data={data} />}
          {tab === "sections" && <SectionsTab settings={settings} update={update} />}
          {tab === "items" && <ItemsTab settings={settings} update={update} data={data} />}
          {tab === "ats" && (
            <AtsTab
              settings={settings}
              update={update}
              score={ats.score}
              checks={ats.checks}
              match={match}
              goTo={(t) => setTab(t as Tab)}
            />
          )}
        </div>

        <Preview data={data} settings={settings} onPages={setPages} />
      </div>
    </div>
  );
}

function scoreClass(score: number) {
  return score >= 80 ? "good" : score >= 60 ? "ok" : "bad";
}

// ---------------------------------------------------------------------------
// Design
// ---------------------------------------------------------------------------

function DesignTab({ settings, update, siteUrl, isPublic }: { settings: CvSettings; update: Update; siteUrl: string; isPublic: boolean }) {
  return (
    <div className="cvb-panel">
      <div className="a-field">
        <span className="a-label">Template</span>
        <div className="cvb-templates">
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`cvb-template${settings.template === t.id ? " active" : ""}`}
              onClick={() => update({ template: t.id })}
            >
              <span className={`cvb-thumb cvb-thumb-${t.id}`} style={{ "--acc": t.id === "ats" ? "#111" : settings.accent } as React.CSSProperties}>
                <i />
                <i />
                <i />
              </span>
              <strong>{t.label}</strong>
              <small>{t.hint}</small>
            </button>
          ))}
        </div>
      </div>

      {settings.template !== "ats" && (
        <div className="a-field">
          <span className="a-label">Accent color</span>
          <div className="cvb-swatches">
            {accents.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Use color ${c}`}
                className={settings.accent === c ? "active" : ""}
                style={{ background: c }}
                onClick={() => update({ accent: c })}
              />
            ))}
            <label className="cvb-custom-color" title="Custom color">
              <input type="color" value={settings.accent} onChange={(e) => update({ accent: e.target.value })} />
              <i className="fas fa-eye-dropper"></i>
            </label>
          </div>
        </div>
      )}

      <div className="cvb-two">
        <label className="a-field">
          <span className="a-label">Font</span>
          <select className="a-input" value={settings.font} onChange={(e) => update({ font: e.target.value as CvFont })}>
            {fonts.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label className="a-field">
          <span className="a-label">Paper</span>
          <select className="a-input" value={settings.paper} onChange={(e) => update({ paper: e.target.value as CvPaper })}>
            {(Object.keys(paperSizes) as CvPaper[]).map((p) => (
              <option key={p} value={p}>
                {paperSizes[p].label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="a-field">
        <span className="a-label">Text size — {settings.fontSize}pt</span>
        <input type="range" min={8} max={12} step={0.5} value={settings.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })} />
      </label>

      <label className="a-field">
        <span className="a-label">Line spacing — {settings.lineHeight.toFixed(2)}</span>
        <input type="range" min={1.1} max={1.8} step={0.05} value={settings.lineHeight} onChange={(e) => update({ lineHeight: Number(e.target.value) })} />
      </label>

      <div className="a-field">
        <span className="a-label">Margins</span>
        <div className="cvb-segmented">
          {(Object.keys(marginSizes) as CvMargins[]).map((m) => (
            <button key={m} type="button" className={settings.margins === m ? "active" : ""} onClick={() => update({ margins: m })}>
              {m[0].toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="a-field">
        <span className="a-label">Entry links (demos, company sites…)</span>
        <div className="cvb-segmented">
          {linkStyles.map((l) => (
            <button key={l.id} type="button" className={settings.linkStyle === l.id ? "active" : ""} onClick={() => update({ linkStyle: l.id })}>
              {l.label}
            </button>
          ))}
        </div>
        <span className="a-hint">
          {settings.linkStyle === "icon"
            ? "Clickable link icon next to the title — clean for emailed PDFs."
            : settings.linkStyle === "text"
              ? "Shows the address — best for ATS portals and printed copies."
              : "Links are kept but not shown on the CV."}{" "}
          Add links in the Items tab.
        </span>
      </div>

      <div className="cvb-divider" />

      <div className="a-field">
        <span className="a-label">Header contact details</span>
        <div className="cvb-checks">
          {contactFields.map((f) => (
            <label className="a-check" key={f.id}>
              <input
                type="checkbox"
                checked={settings.contact[f.id]}
                onChange={(e) => update({ contact: { ...settings.contact, [f.id]: e.target.checked } })}
              />
              {f.label}
            </label>
          ))}
        </div>
        {settings.contact.website && (
          <input
            className="a-input"
            type="url"
            placeholder={siteUrl || "https://your-portfolio.com"}
            value={settings.websiteUrl}
            onChange={(e) => update({ websiteUrl: e.target.value })}
          />
        )}
        <span className="a-hint">Edit the values themselves in Profile.</span>
      </div>

      <label className="a-check">
        <input type="checkbox" checked={settings.showPhoto} onChange={(e) => update({ showPhoto: e.target.checked })} />
        Show profile photo <small className="a-muted">(not recommended for ATS / US-UK)</small>
      </label>

      <label className="a-check">
        <input type="checkbox" checked={settings.useAsResume} disabled={!isPublic} onChange={(e) => update({ useAsResume: e.target.checked })} />
        Site&apos;s &ldquo;Resume&rdquo; button opens this CV {!isPublic && <small className="a-muted">(make it public first)</small>}
      </label>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

function ContentTab({ settings, update, data }: { settings: CvSettings; update: Update; data: CvData }) {
  const langs = settings.languages;
  const summaryLen = (settings.summary.trim() || data.profile.hero_description).length;
  return (
    <div className="cvb-panel">
      <label className="a-field">
        <span className="a-label">Headline / target job title</span>
        <input
          className="a-input"
          value={settings.headline}
          placeholder={data.profile.roles[0] ?? "e.g. Machine Learning Engineer Intern"}
          onChange={(e) => update({ headline: e.target.value })}
        />
        <span className="a-hint">Match the title in the job posting — ATS weigh it heavily.</span>
      </label>

      <label className="a-field">
        <span className="a-label">
          Professional summary <span className={summaryLen > 700 || summaryLen < 150 ? "cvb-count warn" : "cvb-count"}>{summaryLen} chars</span>
        </span>
        <textarea
          className="a-input"
          rows={5}
          value={settings.summary}
          placeholder={data.profile.hero_description}
          onChange={(e) => update({ summary: e.target.value })}
        />
        <span className="a-hint">2–4 lines: who you are, your strongest skills, what you&apos;re looking for. Empty = your hero intro.</span>
      </label>

      <div className="a-field">
        <span className="a-label">Core competencies (keywords)</span>
        <ChipsInput value={settings.keywords} onChange={(keywords) => update({ keywords })} placeholder="e.g. Machine Learning, then Enter" />
        <span className="a-hint">Exact phrases from job postings. Use the ATS tab to find missing ones.</span>
      </div>

      <div className="a-field">
        <span className="a-label">Languages</span>
        {langs.map((l, i) => (
          <div className="cvb-row" key={i}>
            <input
              className="a-input"
              placeholder="Language"
              value={l.name}
              onChange={(e) => update({ languages: langs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
            />
            <select
              className="a-input"
              value={l.level}
              onChange={(e) => update({ languages: langs.map((x, j) => (j === i ? { ...x, level: e.target.value } : x)) })}
            >
              {[...levelOptions, ...(levelOptions.includes(l.level) ? [] : [l.level])].map((o) => (
                <option key={o} value={o}>
                  {o || "Level…"}
                </option>
              ))}
            </select>
            <button type="button" className="a-icon-btn a-icon-danger" aria-label="Remove language" onClick={() => update({ languages: langs.filter((_, j) => j !== i) })}>
              <i className="fas fa-times"></i>
            </button>
          </div>
        ))}
        <button type="button" className="a-btn cvb-add" onClick={() => update({ languages: [...langs, { name: "", level: "" }] })}>
          <i className="fas fa-plus"></i> Add language
        </button>
      </div>

      <div className="a-field">
        <span className="a-label">Interests</span>
        <ChipsInput value={settings.interests} onChange={(interests) => update({ interests })} placeholder="e.g. Chess, then Enter" />
        <span className="a-hint">Hidden by default — turn it on in Sections.</span>
      </div>
    </div>
  );
}

const levelOptions = ["", "Native", "Fluent", "Professional (C1)", "Upper intermediate (B2)", "Intermediate (B1)", "Basic (A2)"];

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

function SectionsTab({ settings, update }: { settings: CvSettings; update: Update }) {
  const [open, setOpen] = useState<string | null>(null);
  const { sections, custom } = settings;

  const move = (i: number, dir: -1 | 1) => {
    const next = [...sections];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    update({ sections: next });
  };
  const patchSection = (key: string, patch: Partial<(typeof sections)[number]>) =>
    update({ sections: sections.map((s) => (s.key === key ? { ...s, ...patch } : s)) });

  const addCustom = (title: string) => {
    const id = uid();
    update({
      custom: [...custom, { id, entries: [] }],
      sections: [...sections, { key: `custom:${id}`, title, visible: true }],
    });
    setOpen(`custom:${id}`);
  };
  const removeCustom = (key: string) => {
    if (!confirm("Delete this custom section and its entries?")) return;
    update({ custom: custom.filter((c) => `custom:${c.id}` !== key), sections: sections.filter((s) => s.key !== key) });
  };
  const setEntries = (key: string, entries: CvEntry[]) => update({ custom: custom.map((c) => (`custom:${c.id}` === key ? { ...c, entries } : c)) });

  return (
    <div className="cvb-panel">
      <p className="a-hint">Reorder, rename or hide sections. Students usually put Education and Projects before Experience.</p>
      <ul className="cvb-sections">
        {sections.map((s, i) => {
          const isCustom = s.key.startsWith("custom:");
          const entries = isCustom ? (custom.find((c) => `custom:${c.id}` === s.key)?.entries ?? []) : [];
          return (
            <li key={s.key} className={s.visible ? "" : "is-off"}>
              <div className="cvb-section-row">
                <div className="a-order">
                  <button className="a-icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                    <i className="fas fa-chevron-up"></i>
                  </button>
                  <button className="a-icon-btn" disabled={i === sections.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                    <i className="fas fa-chevron-down"></i>
                  </button>
                </div>
                <input className="a-input" value={s.title} aria-label="Section title" onChange={(e) => patchSection(s.key, { title: e.target.value })} />
                {isCustom && (
                  <button className="a-icon-btn" title="Edit entries" onClick={() => setOpen(open === s.key ? null : s.key)}>
                    <i className="fas fa-pen"></i>
                  </button>
                )}
                <button className="a-icon-btn" title={s.visible ? "Hide section" : "Show section"} onClick={() => patchSection(s.key, { visible: !s.visible })}>
                  <i className={s.visible ? "fas fa-eye" : "fas fa-eye-slash"}></i>
                </button>
                {isCustom ? (
                  <button className="a-icon-btn a-icon-danger" title="Delete section" onClick={() => removeCustom(s.key)}>
                    <i className="fas fa-trash"></i>
                  </button>
                ) : (
                  <button
                    className="a-icon-btn"
                    title="Reset title"
                    onClick={() => patchSection(s.key, { title: builtinSections.find((b) => b.key === s.key)?.title ?? s.title })}
                  >
                    <i className="fas fa-undo"></i>
                  </button>
                )}
              </div>
              {isCustom && open === s.key && <CustomEntries entries={entries} onChange={(e) => setEntries(s.key, e)} />}
            </li>
          );
        })}
      </ul>

      <div className="a-field">
        <span className="a-label">Add a section</span>
        <div className="cvb-presets">
          {["Volunteering", "Awards & Honors", "Leadership & Activities", "Publications", "Hackathons", "References"].map((t) => (
            <button key={t} type="button" className="a-btn" onClick={() => addCustom(t)}>
              <i className="fas fa-plus"></i> {t}
            </button>
          ))}
          <button type="button" className="a-btn" onClick={() => addCustom("Custom Section")}>
            <i className="fas fa-plus"></i> Custom…
          </button>
        </div>
      </div>

      <button
        type="button"
        className="a-btn a-btn-ghost cvb-add"
        onClick={() => update({ sections: defaultCvSettings.sections.concat(sections.filter((s) => s.key.startsWith("custom:"))) })}
      >
        Reset order & titles
      </button>
    </div>
  );
}

function CustomEntries({ entries, onChange }: { entries: CvEntry[]; onChange: (e: CvEntry[]) => void }) {
  const patch = (id: string, p: Partial<CvEntry>) => onChange(entries.map((e) => (e.id === id ? { ...e, ...p } : e)));
  return (
    <div className="cvb-entries">
      {entries.map((e, i) => (
        <div className="cvb-entry" key={e.id}>
          <div className="cvb-row">
            <input className="a-input" placeholder="Title" value={e.title} onChange={(ev) => patch(e.id, { title: ev.target.value })} />
            <input className="a-input cvb-date-input" placeholder="Date" value={e.date} onChange={(ev) => patch(e.id, { date: ev.target.value })} />
          </div>
          <input className="a-input" placeholder="Organization, place…" value={e.subtitle} onChange={(ev) => patch(e.id, { subtitle: ev.target.value })} />
          <div className="cvb-input-icon">
            <i className="fas fa-link"></i>
            <input className="a-input" type="url" placeholder="Link (optional)" value={e.link ?? ""} onChange={(ev) => patch(e.id, { link: ev.target.value })} />
          </div>
          <textarea
            className="a-input"
            rows={3}
            placeholder="Description — one line per bullet point"
            value={e.description}
            onChange={(ev) => patch(e.id, { description: ev.target.value })}
          />
          <div className="cvb-entry-actions">
            <button
              className="a-icon-btn"
              disabled={i === 0}
              aria-label="Move entry up"
              onClick={() => {
                const next = [...entries];
                [next[i - 1], next[i]] = [next[i], next[i - 1]];
                onChange(next);
              }}
            >
              <i className="fas fa-chevron-up"></i>
            </button>
            <button className="a-icon-btn a-icon-danger" aria-label="Delete entry" onClick={() => onChange(entries.filter((x) => x.id !== e.id))}>
              <i className="fas fa-trash"></i>
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="a-btn cvb-add" onClick={() => onChange([...entries, { id: uid(), title: "", subtitle: "", date: "", description: "" }])}>
        <i className="fas fa-plus"></i> Add entry
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Items (choose & tailor portfolio entries)
// ---------------------------------------------------------------------------

type ItemRow = { id: string; label: string; sub: string; original?: Required<CvOverride> };

function ItemsTab({ settings, update, data }: { settings: CvSettings; update: Update; data: CvData }) {
  const [open, setOpen] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState<string | null>(null);
  const hidden = new Set(settings.hiddenItems);
  const toggle = (id: string) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    update({ hiddenItems: [...next] });
  };
  const setOverride = (id: string, o: CvOverride | null) => {
    const next = { ...settings.overrides };
    if (o && Object.values(o).some((v) => v?.trim())) next[id] = o;
    else delete next[id];
    update({ overrides: next });
  };

  const exp = (kind: "work" | "education"): ItemRow[] =>
    data.experiences
      .filter((e) => e.kind === kind)
      .map((e) => ({
        id: e.id,
        label: e.title,
        sub: e.organization,
        original: { title: e.title, subtitle: e.organization, date: e.date_range, description: e.description, link: "" },
      }));

  const groups: { title: string; href: string; items: ItemRow[] }[] = [
    { title: "Experience", href: "/admin/experience", items: exp("work") },
    { title: "Education", href: "/admin/experience", items: exp("education") },
    {
      title: "Projects",
      href: "/admin/projects",
      items: data.projects.map((p) => ({
        id: p.id,
        label: p.title,
        sub: p.tech.join(", "),
        original: { title: p.title, subtitle: p.tech.join(" · "), date: "", description: p.description, link: p.live_url || p.github_url || "" },
      })),
    },
    { title: "Skill groups", href: "/admin/skills", items: data.skills.map((s) => ({ id: s.id, label: s.title, sub: `${s.skills.length} skills` })) },
    { title: "Certifications", href: "/admin/certifications", items: data.certifications.map((c) => ({ id: c.id, label: c.title, sub: c.issuer })) },
  ];

  return (
    <div className="cvb-panel">
      <p className="a-hint">
        Pick what appears on this CV. Use <i className="fas fa-link"></i> to add a link (project demo, company website) and{" "}
        <strong>Tailor</strong> to rewrite an entry for this CV only — your website stays unchanged.
      </p>
      {groups.map((g) => (
        <div key={g.title} className="cvb-group">
          <div className="cvb-group-head">
            <span className="a-label">{g.title}</span>
            <Link href={g.href} className="a-muted-link">
              Edit / add <i className="fas fa-arrow-right"></i>
            </Link>
          </div>
          {g.items.length === 0 && <span className="a-hint">Nothing here yet.</span>}
          {g.items.map((item) => {
            const o = settings.overrides[item.id];
            const tailored = !!o && (["title", "subtitle", "date", "description"] as const).some((k) => o[k]?.trim());
            const link = o?.link?.trim() || item.original?.link || "";
            const linkInvalid = !!o?.link?.trim() && !normalizeLink(o.link);
            return (
              <div key={item.id} className="cvb-item-wrap">
                <div className="cvb-item-row">
                  <label className="a-check cvb-item">
                    <input type="checkbox" checked={!hidden.has(item.id)} onChange={() => toggle(item.id)} />
                    <span>
                      {o?.title?.trim() || item.label}
                      {item.sub && <small className="a-muted"> — {item.sub}</small>}
                      {tailored && <em className="a-pill">Tailored</em>}
                    </span>
                  </label>
                  {item.original && (
                    <div className="cvb-item-actions">
                      <button
                        type="button"
                        className={`a-icon-btn cvb-link-btn${link ? " has-link" : ""}`}
                        title={link ? `Link: ${link}` : "Add a link"}
                        aria-label={link ? "Edit link" : "Add a link"}
                        aria-expanded={linkOpen === item.id}
                        onClick={() => setLinkOpen(linkOpen === item.id ? null : item.id)}
                      >
                        <i className="fas fa-link"></i>
                      </button>
                      <button type="button" className="a-btn a-btn-ghost cvb-tailor" onClick={() => setOpen(open === item.id ? null : item.id)}>
                        {open === item.id ? "Close" : "Tailor"}
                      </button>
                    </div>
                  )}
                </div>
                {item.original && linkOpen === item.id && (
                  <div className="cvb-link-row">
                    <input
                      className="a-input"
                      type="url"
                      autoFocus
                      placeholder={item.original.link || (g.title === "Projects" ? "https://demo… or GitHub" : "https://company-website.com")}
                      value={o?.link ?? ""}
                      onChange={(e) => setOverride(item.id, { ...o, link: e.target.value })}
                      onKeyDown={(e) => e.key === "Enter" && setLinkOpen(null)}
                    />
                    {o?.link && (
                      <button type="button" className="a-icon-btn" title="Remove link" onClick={() => setOverride(item.id, { ...o, link: "" })}>
                        <i className="fas fa-times"></i>
                      </button>
                    )}
                    <span className={`a-hint${linkInvalid ? " a-hint-error" : ""}`}>
                      {linkInvalid
                        ? "That doesn't look like a web address."
                        : item.original.link && !o?.link
                          ? "Using the link from your portfolio. Type to replace it for this CV."
                          : "For this CV only."}
                    </span>
                  </div>
                )}
                {item.original && open === item.id && (
                  <TailorForm original={item.original} value={o ?? {}} onChange={(v) => setOverride(item.id, v)} />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function TailorForm({ original, value, onChange }: { original: Required<CvOverride>; value: CvOverride; onChange: (v: CvOverride | null) => void }) {
  const set = (k: keyof CvOverride, v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="cvb-entry cvb-tailor-form">
      <div className="cvb-row">
        <input className="a-input" placeholder={original.title} value={value.title ?? ""} onChange={(e) => set("title", e.target.value)} />
        <input className="a-input cvb-date-input" placeholder={original.date || "Date"} value={value.date ?? ""} onChange={(e) => set("date", e.target.value)} />
      </div>
      <input className="a-input" placeholder={original.subtitle || "Subtitle"} value={value.subtitle ?? ""} onChange={(e) => set("subtitle", e.target.value)} />
      <div className="cvb-input-icon">
        <i className="fas fa-link"></i>
        <input className="a-input" type="url" placeholder={original.link || "Link (demo, company website…)"} value={value.link ?? ""} onChange={(e) => set("link", e.target.value)} />
      </div>
      <textarea
        className="a-input"
        rows={6}
        placeholder={original.description || "Description — one line per bullet point"}
        value={value.description ?? ""}
        onChange={(e) => set("description", e.target.value)}
      />
      <div className="cvb-tailor-actions">
        <span className="a-hint">Empty fields use the original. One achievement per line = bullet points.</span>
        <button
          type="button"
          className="a-btn"
          onClick={() => onChange({ ...value, description: splitIntoBullets(value.description?.trim() ? value.description : original.description) })}
          title="Split sentences into separate bullet lines"
        >
          Split into bullets
        </button>
        <button type="button" className="a-btn a-btn-ghost" onClick={() => onChange(null)}>
          Reset
        </button>
      </div>
    </div>
  );
}

/** Turns a paragraph into one sentence per line (each becomes a bullet). */
function splitIntoBullets(text: string) {
  return text
    .replace(/\s*\n+\s*/g, " ")
    .split(/(?<=[.;!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim().replace(/[.;]$/, ""))
    .filter(Boolean)
    .join("\n");
}

// ---------------------------------------------------------------------------
// ATS
// ---------------------------------------------------------------------------

function AtsTab({
  settings,
  update,
  score,
  checks,
  match,
  goTo,
}: {
  settings: CvSettings;
  update: Update;
  score: number;
  checks: AtsCheck[];
  match: ReturnType<typeof matchKeywords>;
  goTo: (tab: string) => void;
}) {
  const addKeyword = (k: string) => {
    // Title-case plain lowercase phrases ("machine learning"); keep "PyTorch", "AWS" as written.
    const label = k === k.toLowerCase() ? k.replace(/(^|\s)\w/g, (m) => m.toUpperCase()) : k;
    if (!settings.keywords.some((x) => x.toLowerCase() === k.toLowerCase())) update({ keywords: [...settings.keywords, label] });
  };

  return (
    <div className="cvb-panel">
      <div className="cvb-score">
        <div className={`cvb-ring ${scoreClass(score)}`} style={{ "--p": score } as React.CSSProperties}>
          <span>{score}</span>
        </div>
        <div>
          <strong>ATS readiness</strong>
          <p className="a-hint">
            {score >= 80 ? "Looks great — ready to send." : score >= 60 ? "Good, with a few fixes below." : "Fix the items below before applying."}
          </p>
        </div>
      </div>

      <ul className="cvb-checks-list">
        {checks.map((c) => (
          <li key={c.id} className={`cvb-check ${c.level}`}>
            <i className={c.level === "pass" ? "fas fa-check-circle" : c.level === "warn" ? "fas fa-exclamation-circle" : "fas fa-times-circle"}></i>
            <div>
              <strong>{c.title}</strong>
              <p>{c.detail}</p>
              {c.tab && c.level !== "pass" && (
                <button type="button" className="cvb-fix" onClick={() => goTo(c.tab!)}>
                  Fix in {c.tab[0].toUpperCase() + c.tab.slice(1)} →
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="cvb-divider" />

      <label className="a-field">
        <span className="a-label">Job description match</span>
        <textarea
          className="a-input"
          rows={7}
          placeholder="Paste the job posting here to see which keywords your CV covers and which are missing."
          value={settings.jobDescription}
          onChange={(e) => update({ jobDescription: e.target.value })}
        />
        <span className="a-hint">Saved with this CV. Tip: duplicate your main CV for each job and tailor it.</span>
      </label>

      {settings.jobDescription.trim() && !match && <p className="a-hint">Paste a bit more of the posting to analyze it.</p>}

      {match && (
        <div className="cvb-match">
          <div className="cvb-match-bar">
            <div style={{ width: `${Math.round(match.score * 100)}%` }} />
          </div>
          <p>
            <strong>{Math.round(match.score * 100)}% keyword match</strong>{" "}
            <span className="a-muted">
              ({match.matched.length}/{match.matched.length + match.missing.length})
            </span>
          </p>
          {match.missing.length > 0 && (
            <>
              <span className="a-label">Missing — click to add the ones you really have to Core competencies</span>
              <div className="cvb-kw">
                {match.missing.map((k) => (
                  <button key={k} type="button" className="cvb-kw-missing" onClick={() => addKeyword(k)}>
                    + {k}
                  </button>
                ))}
              </div>
            </>
          )}
          {match.matched.length > 0 && (
            <>
              <span className="a-label">Found in your CV</span>
              <div className="cvb-kw">
                {match.matched.map((k) => (
                  <span key={k} className="cvb-kw-ok">
                    ✓ {k}
                  </span>
                ))}
              </div>
            </>
          )}
          <p className="a-hint">Better still: work missing keywords naturally into your bullets with Items → Tailor.</p>
        </div>
      )}

      <div className="cvb-divider" />

      <div className="a-field">
        <span className="a-label">Strong bullet formula</span>
        <p className="a-hint">
          <strong>Action verb</strong> + what you did + <strong>result with a number</strong>. e.g. &ldquo;Reduced API latency 40% by adding
          Redis caching to the search service.&rdquo;
        </p>
        <div className="cvb-kw">
          {ACTION_VERBS.map((v) => (
            <span key={v} className="cvb-verb">
              {v}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

function ChipsInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setDraft("");
  };
  return (
    <div className="a-tags">
      {value.map((tag) => (
        <span className="a-tag" key={tag}>
          {tag}
          <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))}>
            ×
          </button>
        </span>
      ))}
      <input
        className="a-tags-input"
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={add}
      />
    </div>
  );
}

function Preview({ data, settings, onPages }: { data: CvData; settings: CvSettings; onPages: (n: number) => void }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  const [height, setHeight] = useState(0);
  const paper = paperSizes[settings.paper];
  const padY = mmToPx(marginSizes[settings.margins][0]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const doc = docRef.current;
    if (!frame || !doc) return;
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1, (frame.clientWidth - 32) / paper.w));
      setHeight(doc.offsetHeight);
    });
    ro.observe(frame);
    ro.observe(doc);
    return () => ro.disconnect();
  }, [paper.w]);

  // Printed pages each hold (page height − top/bottom margin) of content.
  const usable = paper.h - 2 * padY;
  const content = Math.max(0, (height || paper.h) - 2 * padY);
  const pages = Math.max(1, Math.ceil((content - 2) / usable));
  useEffect(() => onPages(pages), [pages, onPages]);

  return (
    <div className="cvb-preview" ref={frameRef}>
      <div className="cvb-preview-meta">
        Live preview · {paper.css === "A4" ? "A4" : "US Letter"} · {pages} page{pages > 1 ? "s" : ""}
        {pages > 1 && <span> — red lines show page breaks</span>}
      </div>
      <div className="cvb-sheet-wrap" style={{ width: paper.w * scale, height: (height || paper.h) * scale }}>
        <div ref={docRef} className="cvb-sheet" style={{ transform: `scale(${scale})` }}>
          <CvDocument data={data} settings={settings} />
          {Array.from({ length: pages - 1 }, (_, i) => (
            <div key={i} className="cvb-page-break" style={{ top: padY + usable * (i + 1) }}>
              <span>Page {i + 2}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
