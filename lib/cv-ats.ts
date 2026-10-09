// Heuristic ATS (applicant tracking system) review of a CV. These are the checks recruiters and
// ATS parsers most commonly trip on; they're guidance, not a guarantee from any specific ATS.
import type { CvSettings } from "./cv";
import { cvToText, type ResolvedCv, type ResolvedEntry } from "./cv-resolve";

export type CheckLevel = "pass" | "warn" | "fail";
export type AtsCheck = { id: string; level: CheckLevel; title: string; detail: string; tab?: string };

const STANDARD_TITLES: Record<string, string[]> = {
  summary: ["summary", "professional summary", "profile", "career summary", "professional profile", "objective", "career objective"],
  keywords: ["core competencies", "key skills", "areas of expertise", "skills", "competencies", "key competencies"],
  experience: ["experience", "work experience", "professional experience", "employment history", "work history", "relevant experience", "internships", "internship experience"],
  education: ["education", "academic background", "education and training"],
  projects: ["projects", "personal projects", "academic projects", "key projects", "selected projects", "technical projects"],
  skills: ["skills", "technical skills", "core skills", "tools and technologies", "technologies", "skills and tools"],
  certifications: ["certifications", "certificates", "licenses and certifications", "licenses & certifications", "certifications and licenses"],
  languages: ["languages", "language skills"],
  interests: ["interests", "hobbies", "hobbies and interests", "activities"],
};

const WEAK_STARTS = [
  "responsible for", "worked on", "helped", "assisted", "participated in", "involved in",
  "tasked with", "duties included", "in charge of", "worked with",
];

export const ACTION_VERBS = [
  "Built", "Designed", "Developed", "Led", "Launched", "Automated", "Optimized", "Reduced",
  "Increased", "Improved", "Delivered", "Implemented", "Architected", "Deployed", "Analyzed",
  "Trained", "Evaluated", "Integrated", "Migrated", "Streamlined", "Mentored", "Shipped",
];

const FIRST_PERSON = /\b(i|me|my|mine|myself)\b/i;
const HAS_METRIC = /(\d|%|\bx\d|\bten\b|\bhundred|\bthousand|\bmillion)/i;

function dateStyle(date: string) {
  const d = date.trim();
  if (!d) return "";
  if (/\b\d{1,2}\/\d{4}\b/.test(d)) return "MM/YYYY";
  if (/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}\b/i.test(d)) return "Month YYYY";
  if (/\b\d{4}-\d{2}\b/.test(d)) return "YYYY-MM";
  if (/\b\d{4}\b/.test(d)) return "YYYY";
  return "other";
}

export function analyzeCv(cv: ResolvedCv, s: CvSettings, pages: number, match: KeywordMatch | null) {
  const checks: AtsCheck[] = [];
  const add = (c: AtsCheck) => checks.push(c);
  const section = (key: string) => cv.sections.find((x) => x.key === key);

  // Layout
  if (s.template === "sidebar") {
    add({ id: "layout", level: "warn", tab: "design", title: "Two-column layout", detail: "Some ATS parsers read columns out of order. Use the ATS or Classic template when applying through online portals." });
  } else {
    add({ id: "layout", level: "pass", title: "Single-column layout", detail: "Parsers read your CV top to bottom in the right order." });
  }

  if (cv.photo) {
    add({ id: "photo", level: "warn", tab: "design", title: "Photo included", detail: "ATS can't read photos, and many US/UK employers ask you not to include one. Keep it only where photos are expected." });
  }

  const linked = cv.sections.some((x) => x.kind === "entries" && x.entries.some((e) => e.link));
  if (linked && s.linkStyle === "icon") {
    add({ id: "links", level: "warn", tab: "design", title: "Links shown as icons", detail: "Icons are clickable in the PDF, but ATS and printed copies can't see the address. Switch Links to \"Text\" for job portals." });
  }

  if (s.fontSize < 9.5) {
    add({ id: "font", level: "warn", tab: "design", title: "Text is small", detail: `${s.fontSize}pt is hard to read. Aim for 10–11pt; trim content instead of shrinking text.` });
  }

  // Contact
  const fields = new Set(cv.contact.map((c) => c.field));
  if (!fields.has("email") || !fields.has("phone")) {
    add({ id: "contact", level: "fail", tab: "design", title: "Missing contact details", detail: "Show both email and phone so recruiters can reach you." });
  } else if (!fields.has("linkedin")) {
    add({ id: "contact", level: "warn", tab: "design", title: "No LinkedIn", detail: "Recruiters usually check LinkedIn — add it to the header." });
  } else {
    add({ id: "contact", level: "pass", title: "Contact details complete", detail: "Email, phone and LinkedIn are in the header as plain text." });
  }

  // Headings
  const odd = cv.sections.filter((x) => {
    const std = STANDARD_TITLES[x.key];
    return std && !std.includes(x.title.trim().toLowerCase());
  });
  if (odd.length) {
    add({ id: "headings", level: "warn", tab: "sections", title: "Non-standard section titles", detail: `ATS look for standard headings. Rename: ${odd.map((o) => `"${o.title}" → "${STANDARD_TITLES[o.key][o.key === "summary" ? 1 : 0].replace(/\b\w/g, (m) => m.toUpperCase())}"`).join(", ")}.` });
  } else {
    add({ id: "headings", level: "pass", title: "Standard section titles", detail: "ATS can recognize every section." });
  }

  // Summary
  const summary = section("summary");
  if (!summary || summary.kind !== "text") {
    add({ id: "summary", level: "warn", tab: "content", title: "No summary", detail: "Add a 2–4 line summary with your target role and strongest skills." });
  } else if (summary.text.length < 150 || summary.text.length > 700) {
    add({ id: "summary", level: "warn", tab: "content", title: summary.text.length < 150 ? "Summary is short" : "Summary is long", detail: `It's ${summary.text.length} characters. 250–550 (2–4 lines) works best.` });
  } else {
    add({ id: "summary", level: "pass", title: "Summary length", detail: "Concise and scannable." });
  }

  // Experience bullets
  const entries: ResolvedEntry[] = ["experience", "projects"].flatMap((k) => {
    const sec = section(k);
    return sec?.kind === "entries" ? sec.entries : [];
  });
  const bullets = entries.flatMap((e) => (e.bullets.length ? e.bullets : e.text ? [e.text] : []));
  const work = section("experience");
  if (!work || work.kind !== "entries") {
    add({ id: "experience", level: "fail", tab: "sections", title: "No experience section", detail: "Include internships, jobs or significant projects under Experience." });
  } else {
    const paragraphs = work.entries.filter((e) => e.bullets.length < 2);
    add(
      paragraphs.length
        ? { id: "bullets", level: "warn", tab: "items", title: "Use bullet points", detail: `${paragraphs.map((e) => e.title).join(", ")} ${paragraphs.length > 1 ? "are" : "is"} written as a paragraph. Put each achievement on its own line (Items → Tailor) for 3–5 bullets.` }
        : { id: "bullets", level: "pass", title: "Bullet points", detail: "Experience is written as scannable bullets." },
    );
  }

  if (bullets.length) {
    const metric = bullets.filter((b) => HAS_METRIC.test(b)).length;
    const ratio = metric / bullets.length;
    add(
      ratio >= 0.4
        ? { id: "metrics", level: "pass", title: "Quantified achievements", detail: `${metric} of ${bullets.length} bullets include numbers.` }
        : { id: "metrics", level: "warn", tab: "items", title: "Add numbers", detail: `Only ${metric} of ${bullets.length} bullets include a metric. Show impact: users, %, time saved, scale.` },
    );

    const weak = bullets.filter((b) => WEAK_STARTS.some((w) => b.toLowerCase().startsWith(w)));
    if (weak.length) {
      add({ id: "verbs", level: "warn", tab: "items", title: "Weak openings", detail: `${weak.length} bullet${weak.length > 1 ? "s start" : " starts"} with phrases like "${WEAK_STARTS.find((w) => weak[0].toLowerCase().startsWith(w))}". Start with an action verb: ${ACTION_VERBS.slice(0, 6).join(", ")}…` });
    } else {
      add({ id: "verbs", level: "pass", title: "Strong action verbs", detail: "No bullets start with passive phrases." });
    }
  }

  const allText = cvToText(cv);
  const pronounHits = [summary?.kind === "text" ? summary.text : "", ...bullets].filter((t) => FIRST_PERSON.test(t)).length;
  if (pronounHits) {
    add({ id: "pronouns", level: "warn", tab: "content", title: "First-person pronouns", detail: `"I", "me" or "my" appears in ${pronounHits} place${pronounHits > 1 ? "s" : ""}. CVs conventionally drop them ("Built…" not "I built…").` });
  }

  // Dates
  const dated = ["experience", "education"].flatMap((k) => {
    const sec = section(k);
    return sec?.kind === "entries" ? sec.entries : [];
  });
  const missing = dated.filter((e) => !e.date.trim());
  const styles = new Set(dated.map((e) => dateStyle(e.date)).filter((d) => d && d !== "YYYY"));
  if (missing.length) {
    add({ id: "dates", level: "warn", tab: "items", title: "Missing dates", detail: `Add dates to: ${missing.map((e) => e.title).join(", ")}.` });
  } else if (styles.size > 1) {
    add({ id: "dates", level: "warn", tab: "items", title: "Mixed date formats", detail: `You use ${[...styles].join(" and ")}. Pick one format (e.g. "02/2025 – 05/2025") everywhere.` });
  } else if (dated.length) {
    add({ id: "dates", level: "pass", title: "Consistent dates", detail: "Every entry has a date in the same format." });
  }

  // Skills
  const skillCount =
    (section("skills")?.kind === "skills" ? (section("skills") as { groups: { skills: string[] }[] }).groups.reduce((n, g) => n + g.skills.length, 0) : 0) +
    s.keywords.length;
  add(
    skillCount >= 8
      ? { id: "skills", level: "pass", title: "Skills listed", detail: `${skillCount} skills and keywords for ATS to match.` }
      : { id: "skills", level: "warn", tab: "content", title: "Few skills listed", detail: "List at least 8 relevant skills or core competencies — ATS rank CVs by keyword matches." },
  );

  // Length
  add(
    pages <= 1
      ? { id: "length", level: "pass", title: "One page", detail: "Ideal for students and early-career roles." }
      : pages === 2
        ? { id: "length", level: "warn", tab: "design", title: "Two pages", detail: "Fine with 5+ years of experience; otherwise trim to one page (hide items, lower margins or text size)." }
        : { id: "length", level: "fail", tab: "design", title: `${pages} pages`, detail: "Too long. Keep it to 1–2 pages by hiding less relevant items." },
  );

  // Special characters that some parsers mangle
  if (/[☀-➿\u{1F300}-\u{1FAFF}]/u.test(allText)) {
    add({ id: "symbols", level: "warn", title: "Emoji or symbols", detail: "Remove emoji and decorative symbols — many ATS turn them into garbage characters." });
  }

  // Job match
  if (match) {
    const pct = Math.round(match.score * 100);
    add(
      pct >= 65
        ? { id: "match", level: "pass", tab: "ats", title: `Job match ${pct}%`, detail: "Strong keyword overlap with the job description." }
        : { id: "match", level: pct >= 40 ? "warn" : "fail", tab: "ats", title: `Job match ${pct}%`, detail: `Add the missing keywords you genuinely have: ${match.missing.slice(0, 6).join(", ")}${match.missing.length > 6 ? "…" : ""}.` },
    );
  }

  const weight = { pass: 1, warn: 0.5, fail: 0 };
  const score = Math.round((checks.reduce((n, c) => n + weight[c.level], 0) / checks.length) * 100);
  const order = { fail: 0, warn: 1, pass: 2 };
  checks.sort((a, b) => order[a.level] - order[b.level]);
  return { score, checks };
}

// ---------------------------------------------------------------------------
// Job description keyword matching
// ---------------------------------------------------------------------------

const STOPWORDS = new Set(
  `a about above across after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each either etc few for from further had has have having he her here hers him his how i if in into is it its itself just me more most must my no nor not now of off on once only or other our ours out over own per plus same she should so some such than that the their them then there these they this those through to too under until up upon us very was we were what when where which while who whom why will with within without would you your yours
  ability able across along apply applicant applicants based benefits best candidate candidates company culture day days degree eg environment equal etc excellent experience experienced familiarity familiar field flexible full good great help highly ideal ideally including individual job join key knowledge level like looking minimum new nice offer opportunity opportunities plus position preferred proven related required requirement requirements responsibilities responsible role salary skill skills strong team teams time understanding using well work working world year years you'll we're you're it's team's who'll`.split(/\s+/),
);

/** "CI / CD" and "ci/cd", "Node.js" and "node.js" etc. compare equal. */
const normalize = (t: string) => t.toLowerCase().replace(/\s*\/\s*/g, "/").replace(/\s+/g, " ");

export type KeywordMatch = { score: number; matched: string[]; missing: string[] };

// Multi-word skills and lowercase terms that capitalization alone won't catch.
const SKILL_PHRASES = [
  "machine learning", "deep learning", "computer vision", "natural language processing", "reinforcement learning",
  "large language models", "generative ai", "data pipelines", "data pipeline", "data analysis", "data analytics",
  "data science", "data engineering", "data visualization", "data modeling", "feature engineering", "model evaluation",
  "model deployment", "model training", "prompt engineering", "fine-tuning", "fine tuning", "vector databases",
  "vector database", "time series", "a/b testing", "statistical analysis", "statistics", "big data", "cloud computing",
  "distributed systems", "system design", "microservices", "rest apis", "rest api", "unit testing", "test automation",
  "ci/cd", "version control", "object-oriented programming", "algorithms", "data structures", "agile", "scrum",
  "recommender systems", "object detection", "information retrieval", "semantic search", "embeddings", "transformers",
  "web development", "full-stack", "front-end", "back-end", "responsive design", "etl", "dashboards", "mlops", "devops",
  "problem solving", "communication", "teamwork", "leadership",
];

// Capitalized words that aren't skills.
const NOT_SKILLS = new Set(
  "i we you our your the a an this that in on at for with as if and or but to of is are be will join about who what why how requirements responsibilities qualifications experience familiarity knowledge skills nice bonus plus benefits must should please apply team company role position job intern internship engineer developer january february march april may june july august september october november december monday friday remote hybrid".split(" "),
);

/** Terms that matter in a job posting: technologies, known skill phrases, and repeated words/phrases. */
export function extractKeywords(jd: string, known: string[] = []): string[] {
  const lower = jd.toLowerCase().replace(/[’']/g, "'");
  const counts = new Map<string, number>();
  const display = new Map<string, string>(); // keeps "PyTorch" rather than "pytorch"
  const bump = (k: string, n = 1) => {
    const key = normalize(k);
    counts.set(key, (counts.get(key) ?? 0) + n);
    if (!display.has(key) || (display.get(key) === key && k !== key)) display.set(key, k);
  };

  // 1. Technologies / proper nouns: tokens with inner capitals (PyTorch, AWS, MLOps) or capitalized mid-sentence (Kubernetes).
  const tokenRe = /[A-Za-z][A-Za-z0-9+#.\/-]*[A-Za-z0-9+#]|[A-Z]/g;
  for (const m of jd.matchAll(tokenRe)) {
    const tok = m[0].replace(/[./-]+$/, "");
    const before = jd.slice(Math.max(0, m.index - 3), m.index);
    const sentenceStart = m.index === 0 || /[.!?:;\n•*-]\s*$/.test(before);
    const innerCaps = /[A-Z].*[A-Z]|[a-z][A-Z]/.test(tok) || /[+#]/.test(tok);
    const capitalized = /^[A-Z]/.test(tok);
    if (NOT_SKILLS.has(tok.toLowerCase())) continue;
    if (innerCaps || (capitalized && !sentenceStart)) bump(tok, 3);
  }

  // 2. Known skill phrases, and the candidate's own skills, found anywhere in the posting.
  for (const phrase of [...SKILL_PHRASES, ...known]) {
    if (phrase.length > 1 && containsTerm(lower, phrase)) bump(phrase, 3);
  }

  // 3. Repeated meaningful words and two-word phrases.
  const tokens = (lower.match(/[a-z0-9][a-z0-9+#./-]*[a-z0-9+#]|[a-z]/g) ?? []).map((t) => t.replace(/[./-]+$/, ""));
  const useful = (t: string) => t.length > 2 && !STOPWORDS.has(t) && !NOT_SKILLS.has(t) && !/^\d+$/.test(t);
  tokens.forEach((t) => useful(t) && bump(t, 0.5));
  for (let i = 0; i < tokens.length - 1; i++) {
    if (useful(tokens[i]) && useful(tokens[i + 1])) bump(`${tokens[i]} ${tokens[i + 1]}`, 0.5);
  }

  // Skills/tech score 3+; generic words and phrases need 2+ mentions to reach 1.
  const ranked = [...counts.entries()]
    .filter(([, n]) => n >= 1)
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term);

  // Drop generic words already covered by a recognized skill phrase (e.g. "learning" in "machine learning").
  const strong = ranked.filter((t) => (counts.get(t) ?? 0) >= 3 && t.includes(" "));
  const own = new Set(known.map(normalize));
  return ranked
    .filter((t) => strong.includes(t) || own.has(t) || !strong.some((p) => p.split(" ").some((w) => t.split(" ").includes(w))))
    .slice(0, 30)
    .map((t) => display.get(t) ?? t);
}

function containsTerm(haystack: string, term: string) {
  const escaped = normalize(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, "i").test(normalize(haystack));
}

export function matchKeywords(jd: string, cv: ResolvedCv, known: string[]): KeywordMatch | null {
  if (jd.trim().length < 80) return null;
  const keywords = extractKeywords(jd, known);
  if (!keywords.length) return null;
  const cvText = cvToText(cv, false).toLowerCase();
  const matched = keywords.filter((k) => containsTerm(cvText, k));
  const missing = keywords.filter((k) => !matched.includes(k));
  return { score: matched.length / keywords.length, matched, missing };
}
