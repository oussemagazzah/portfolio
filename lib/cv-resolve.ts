import { prettyUrl, type CvData, type CvSettings } from "./cv";

export type ResolvedEntry = { id: string; title: string; subtitle: string; date: string; link: string; bullets: string[]; text: string };

export type ResolvedSection = { key: string; title: string } & (
  | { kind: "text"; text: string }
  | { kind: "entries"; entries: ResolvedEntry[] }
  | { kind: "skills"; groups: { id: string; title: string; skills: string[] }[] }
  | { kind: "list"; items: { label: string; detail: string }[] }
  | { kind: "inline"; items: string[] }
);

export type ResolvedContact = { field: string; text: string; href?: string };

export type ResolvedCv = {
  name: string;
  headline: string;
  photo: string | null;
  contact: ResolvedContact[];
  sections: ResolvedSection[];
};

/** Splits a description into bullet lines (one per line); a single line stays a paragraph. */
export function toLines(description: string) {
  return description
    .split(/\n+/)
    .map((l) => l.replace(/^\s*[-•*–]\s*/, "").trim())
    .filter(Boolean);
}

/** Accepts "example.com" as well as full URLs; anything else is dropped. */
export function normalizeLink(url: string | null | undefined) {
  const u = (url ?? "").trim();
  if (!u) return "";
  if (/^(https?:\/\/|mailto:)/i.test(u)) return u;
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(u) ? `https://${u}` : "";
}

function entry(id: string, title: string, subtitle: string, date: string, description: string, link = ""): ResolvedEntry {
  const lines = toLines(description);
  const base = { id, title, subtitle, date, link: normalizeLink(link) };
  return lines.length > 1 ? { ...base, bullets: lines, text: "" } : { ...base, bullets: [], text: lines[0] ?? "" };
}

/** Applies hidden items, per-CV overrides and section order to produce exactly what the CV shows. */
export function resolveCv(data: CvData, s: CvSettings): ResolvedCv {
  const { profile } = data;
  const hidden = new Set(s.hiddenItems);
  const shown = <T extends { id: string }>(items: T[]) => items.filter((i) => !hidden.has(i.id));
  const ov = (id: string) => s.overrides[id] ?? {};
  const pick = (override: string | undefined, original: string) => (override?.trim() ? override : original);

  const experience = (kind: "work" | "education") =>
    shown(data.experiences.filter((e) => e.kind === kind)).map((e) => {
      const o = ov(e.id);
      return entry(e.id, pick(o.title, e.title), pick(o.subtitle, e.organization), pick(o.date, e.date_range), pick(o.description, e.description), o.link);
    });

  const contact: ResolvedContact[] = [];
  const c = s.contact;
  if (c.email && profile.email) contact.push({ field: "email", text: profile.email, href: `mailto:${profile.email}` });
  if (c.phone && profile.phone) contact.push({ field: "phone", text: profile.phone, href: `tel:${profile.phone.replace(/[^\d+]/g, "")}` });
  if (c.location && profile.location) contact.push({ field: "location", text: profile.location });
  if (c.linkedin && profile.linkedin_url) contact.push({ field: "linkedin", text: prettyUrl(profile.linkedin_url), href: profile.linkedin_url });
  if (c.github && profile.github_url) contact.push({ field: "github", text: prettyUrl(profile.github_url), href: profile.github_url });
  if (c.website && s.websiteUrl.trim()) contact.push({ field: "website", text: prettyUrl(s.websiteUrl.trim()), href: s.websiteUrl.trim() });

  const build = (key: string, title: string): ResolvedSection | null => {
    switch (key) {
      case "summary": {
        const text = s.summary.trim() || profile.hero_description;
        return text ? { key, title, kind: "text", text } : null;
      }
      case "keywords":
        return s.keywords.length ? { key, title, kind: "inline", items: s.keywords } : null;
      case "experience":
      case "education": {
        const entries = experience(key === "experience" ? "work" : "education");
        return entries.length ? { key, title, kind: "entries", entries } : null;
      }
      case "projects": {
        const entries = shown(data.projects).map((p) => {
          const o = ov(p.id);
          const link = pick(o.link, p.live_url || p.github_url || "");
          return entry(p.id, pick(o.title, p.title), pick(o.subtitle, p.tech.join(" · ")), o.date ?? "", pick(o.description, p.description), link);
        });
        return entries.length ? { key, title, kind: "entries", entries } : null;
      }
      case "skills": {
        const groups = shown(data.skills).filter((g) => g.skills.length);
        return groups.length ? { key, title, kind: "skills", groups } : null;
      }
      case "certifications": {
        const items = shown(data.certifications).map((c) => ({ label: c.title, detail: c.issuer }));
        return items.length ? { key, title, kind: "list", items } : null;
      }
      case "languages": {
        const items = s.languages.filter((l) => l.name.trim()).map((l) => ({ label: l.name, detail: l.level }));
        return items.length ? { key, title, kind: "list", items } : null;
      }
      case "interests":
        return s.interests.length ? { key, title, kind: "inline", items: s.interests } : null;
      default: {
        const custom = s.custom.find((x) => `custom:${x.id}` === key);
        const entries = (custom?.entries ?? [])
          .filter((e) => e.title.trim() || e.description.trim())
          .map((e) => entry(e.id, e.title, e.subtitle, e.date, e.description, e.link));
        return entries.length ? { key, title, kind: "entries", entries } : null;
      }
    }
  };

  return {
    name: profile.name,
    headline: s.headline.trim() || profile.roles[0] || "",
    photo: s.showPhoto ? profile.avatar_url : null,
    contact,
    sections: s.sections.filter((x) => x.visible).flatMap((x) => build(x.key, x.title) ?? []),
  };
}

/** Plain-text CV — for pasting into online application forms (and for keyword matching). */
export function cvToText(cv: ResolvedCv, withLinks = true) {
  const out: string[] = [cv.name.toUpperCase()];
  if (cv.headline) out.push(cv.headline);
  if (cv.contact.length) out.push(cv.contact.map((c) => c.text).join(" | "));

  for (const sec of cv.sections) {
    out.push("", sec.title.toUpperCase());
    switch (sec.kind) {
      case "text":
        out.push(sec.text);
        break;
      case "inline":
        out.push(sec.items.join(", "));
        break;
      case "list":
        sec.items.forEach((i) => out.push(i.detail ? `${i.label} — ${i.detail}` : i.label));
        break;
      case "skills":
        sec.groups.forEach((g) => out.push(`${g.title}: ${g.skills.join(", ")}`));
        break;
      case "entries":
        sec.entries.forEach((e, i) => {
          if (i > 0) out.push("");
          out.push([e.title, e.subtitle].filter(Boolean).join(" — ") + (e.date ? ` (${e.date})` : ""));
          if (withLinks && e.link) out.push(e.link);
          if (e.text) out.push(e.text);
          e.bullets.forEach((b) => out.push(`- ${b}`));
        });
        break;
    }
  }
  return out.join("\n") + "\n";
}
