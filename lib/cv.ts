import type { PortfolioData } from "./types";

export type CvTemplate = "ats" | "classic" | "sidebar" | "minimal";
export type CvFont = "inter" | "lato" | "merriweather" | "roboto-slab" | "arial" | "georgia";
export type CvPaper = "a4" | "letter";
export type CvMargins = "narrow" | "normal" | "wide";

export type BuiltinSection =
  | "summary"
  | "keywords"
  | "experience"
  | "education"
  | "projects"
  | "skills"
  | "certifications"
  | "languages"
  | "interests";

export type CvSection = {
  /** A built-in key or `custom:<id>` for a custom section. */
  key: string;
  title: string;
  visible: boolean;
};

export type CvEntry = { id: string; title: string; subtitle: string; date: string; description: string; link?: string };
export type CvCustomSection = { id: string; entries: CvEntry[] };
export type CvLanguage = { name: string; level: string };
/** CV-only rewrite of a portfolio entry; empty fields fall back to the original. */
export type CvOverride = Partial<Pick<CvEntry, "title" | "subtitle" | "date" | "description" | "link">>;

/** How entry links (demos, company sites…) appear: clickable icon, visible URL, or not at all. */
export type CvLinkStyle = "icon" | "text" | "none";

export type CvContactField = "email" | "phone" | "location" | "linkedin" | "github" | "website";

export type CvSettings = {
  template: CvTemplate;
  accent: string;
  font: CvFont;
  fontSize: number;
  lineHeight: number;
  paper: CvPaper;
  margins: CvMargins;
  showPhoto: boolean;
  contact: Record<CvContactField, boolean>;
  websiteUrl: string;
  linkStyle: CvLinkStyle;
  /** The site's "Resume" button links to /cv (when this CV is the public one). */
  useAsResume: boolean;
  headline: string;
  summary: string;
  /** "Core competencies" — keyword list, useful for matching job descriptions. */
  keywords: string[];
  sections: CvSection[];
  /** Ids of experiences / projects / certifications / skill groups left out of this CV. */
  hiddenItems: string[];
  overrides: Record<string, CvOverride>;
  languages: CvLanguage[];
  interests: string[];
  custom: CvCustomSection[];
  /** Job posting pasted in the ATS tab, kept so you can re-check this tailored CV later. */
  jobDescription: string;
};

export const builtinSections: CvSection[] = [
  { key: "summary", title: "Professional Summary", visible: true },
  { key: "keywords", title: "Core Competencies", visible: true },
  { key: "experience", title: "Professional Experience", visible: true },
  { key: "education", title: "Education", visible: true },
  { key: "projects", title: "Projects", visible: true },
  { key: "skills", title: "Technical Skills", visible: true },
  { key: "certifications", title: "Certifications", visible: true },
  { key: "languages", title: "Languages", visible: true },
  { key: "interests", title: "Interests", visible: false },
];

export const defaultCvSettings: CvSettings = {
  template: "ats",
  accent: "#1f4e79",
  font: "inter",
  fontSize: 10,
  lineHeight: 1.4,
  paper: "a4",
  margins: "normal",
  showPhoto: false,
  contact: { email: true, phone: true, location: true, linkedin: true, github: true, website: false },
  websiteUrl: "",
  linkStyle: "icon",
  useAsResume: false,
  headline: "",
  summary: "",
  keywords: [],
  sections: builtinSections,
  hiddenItems: [],
  overrides: {},
  languages: [
    { name: "Arabic", level: "Native" },
    { name: "French", level: "Fluent" },
    { name: "English", level: "Fluent" },
  ],
  interests: [],
  custom: [],
  jobDescription: "",
};

export const fontStacks: Record<CvFont, string> = {
  inter: "'Inter', Arial, sans-serif",
  lato: "'Lato', Arial, sans-serif",
  merriweather: "'Merriweather', Georgia, serif",
  "roboto-slab": "'Roboto Slab', Georgia, serif",
  arial: "Arial, Helvetica, sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
};

/** Page sizes in CSS pixels (96dpi) and mm. */
export const paperSizes: Record<CvPaper, { w: number; h: number; css: string; label: string }> = {
  a4: { w: 794, h: 1123, css: "A4", label: "A4 (Europe, most countries)" },
  letter: { w: 816, h: 1056, css: "letter", label: "US Letter (USA, Canada)" },
};

/** Page margins in mm: [vertical, horizontal]. */
export const marginSizes: Record<CvMargins, [number, number]> = {
  narrow: [10, 12],
  normal: [14, 16],
  wide: [18, 22],
};

const MM_TO_PX = 96 / 25.4;
export const mmToPx = (mm: number) => mm * MM_TO_PX;

const templatesList: CvTemplate[] = ["ats", "classic", "sidebar", "minimal"];

/** Fills in anything missing from stored settings so older/partial rows still render. */
export function normalizeCvSettings(raw: unknown): CvSettings {
  const s = (raw && typeof raw === "object" ? raw : {}) as Partial<CvSettings>;
  const merged: CvSettings = {
    ...defaultCvSettings,
    ...s,
    contact: { ...defaultCvSettings.contact, ...(s.contact ?? {}) },
    overrides: s.overrides && typeof s.overrides === "object" ? s.overrides : {},
    keywords: Array.isArray(s.keywords) ? s.keywords : [],
    custom: Array.isArray(s.custom) ? s.custom : [],
    languages: Array.isArray(s.languages) ? s.languages : defaultCvSettings.languages,
    interests: Array.isArray(s.interests) ? s.interests : [],
    hiddenItems: Array.isArray(s.hiddenItems) ? s.hiddenItems : [],
  };

  // Keep stored order, drop unknown keys, and insert any new built-in sections at their default position.
  const customKeys = new Set(merged.custom.map((c) => `custom:${c.id}`));
  const valid = (key: string) => builtinSections.some((b) => b.key === key) || customKeys.has(key);
  const sections = (Array.isArray(s.sections) ? s.sections : []).filter((sec) => sec && valid(sec.key));
  builtinSections.forEach((b, i) => {
    if (!sections.some((sec) => sec.key === b.key)) sections.splice(Math.min(i, sections.length), 0, b);
  });
  for (const key of customKeys) if (!sections.some((sec) => sec.key === key)) sections.push({ key, title: "Custom", visible: true });
  merged.sections = sections;

  merged.fontSize = clamp(Number(merged.fontSize) || 10, 8, 12);
  merged.lineHeight = clamp(Number(merged.lineHeight) || 1.4, 1.1, 1.8);
  if (!/^#[0-9a-f]{6}$/i.test(merged.accent)) merged.accent = defaultCvSettings.accent;
  if (!(merged.font in fontStacks)) merged.font = "inter";
  if (!templatesList.includes(merged.template)) merged.template = "ats";
  if (!(merged.paper in paperSizes)) merged.paper = "a4";
  if (!(merged.margins in marginSizes)) merged.margins = "normal";
  if (!["icon", "text", "none"].includes(merged.linkStyle)) merged.linkStyle = "icon";
  return merged;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export type CvData = PortfolioData;

export type CvRecord = {
  id: string;
  name: string;
  settings: CvSettings;
  is_public: boolean;
  updated_at: string;
};

/** Short display form of a URL, e.g. "github.com/oussemagazzah". */
export function prettyUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
