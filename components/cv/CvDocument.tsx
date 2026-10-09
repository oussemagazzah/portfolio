import { fontStacks, marginSizes, paperSizes, prettyUrl, type CvData, type CvLinkStyle, type CvSettings } from "@/lib/cv";
import { resolveCv, type ResolvedContact, type ResolvedEntry, type ResolvedSection } from "@/lib/cv-resolve";
import "./cv.css";

// Sections placed in the left column of the "sidebar" template.
const SIDE_SECTIONS = new Set(["keywords", "skills", "languages", "interests", "certifications"]);

export default function CvDocument({ data, settings }: { data: CvData; settings: CvSettings }) {
  const cv = resolveCv(data, settings);
  const sidebar = settings.template === "sidebar";
  const paper = paperSizes[settings.paper];
  const [padY, padX] = marginSizes[settings.margins];

  const style = {
    "--cv-accent": settings.template === "ats" ? "#111" : settings.accent,
    "--cv-font": fontStacks[settings.font],
    "--cv-pad-y": `${padY}mm`,
    "--cv-pad-x": `${padX}mm`,
    "--cv-page-h": `${paper.h}px`,
    width: `${paper.w}px`,
    minHeight: `${paper.h}px`,
    fontSize: `${settings.fontSize}pt`,
    lineHeight: settings.lineHeight,
  } as React.CSSProperties;

  // Page size and vertical margins must live in @page so every printed page gets them.
  const printCss = `@media print { @page { size: ${paper.css}; margin: ${padY}mm 0; } }`;

  const main = cv.sections.filter((s) => !sidebar || !SIDE_SECTIONS.has(s.key));
  const side = sidebar ? cv.sections.filter((s) => SIDE_SECTIONS.has(s.key)) : [];

  return (
    <article className={`cv cv-${settings.template}`} style={style} lang="en">
      <style>{printCss}</style>
      {sidebar ? (
        <div className="cv-columns">
          <aside className="cv-aside">
            {cv.photo && <img className="cv-photo" src={cv.photo} alt="" />}
            {cv.contact.length > 0 && (
              <section className="cv-section">
                <h2 className="cv-h2">Contact</h2>
                <Contact items={cv.contact} vertical />
              </section>
            )}
            {side.map((s) => (
              <Section key={s.key} section={s} links={settings.linkStyle} compact />
            ))}
          </aside>
          <div className="cv-main">
            <header className="cv-header">
              <h1 className="cv-name">{cv.name}</h1>
              {cv.headline && <p className="cv-headline">{cv.headline}</p>}
            </header>
            {main.map((s) => (
              <Section key={s.key} section={s} links={settings.linkStyle} />
            ))}
          </div>
        </div>
      ) : (
        <>
          <header className="cv-header-row">
            <div className="cv-header">
              <h1 className="cv-name">{cv.name}</h1>
              {cv.headline && <p className="cv-headline">{cv.headline}</p>}
              <Contact items={cv.contact} />
            </div>
            {cv.photo && <img className="cv-photo" src={cv.photo} alt="" />}
          </header>
          {main.map((s) => (
            <Section key={s.key} section={s} links={settings.linkStyle} />
          ))}
        </>
      )}
    </article>
  );
}

function Section({ section, compact, links }: { section: ResolvedSection; compact?: boolean; links: CvLinkStyle }) {
  return (
    <section className="cv-section">
      <h2 className="cv-h2">{section.title}</h2>
      {section.kind === "text" && <p className="cv-text">{section.text}</p>}
      {section.kind === "inline" &&
        (compact ? (
          <ul className="cv-chips">
            {section.items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        ) : (
          <p className="cv-text cv-inline">{section.items.join(" · ")}</p>
        ))}
      {section.kind === "list" && (
        <ul className="cv-list">
          {section.items.map((i) => (
            <li key={i.label}>
              <strong>{i.label}</strong>
              {i.detail && <span className="cv-muted"> — {i.detail}</span>}
            </li>
          ))}
        </ul>
      )}
      {section.kind === "skills" &&
        (compact ? (
          section.groups.map((g) => (
            <div className="cv-side-group" key={g.id}>
              <h3 className="cv-h3">{g.title}</h3>
              <ul className="cv-chips">
                {g.skills.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          ))
        ) : (
          <dl className="cv-skills">
            {section.groups.map((g) => (
              <div key={g.id}>
                <dt>{g.title}:</dt>{" "}
                <dd>{g.skills.join(", ")}</dd>
              </div>
            ))}
          </dl>
        ))}
      {section.kind === "entries" && section.entries.map((e) => <Entry key={e.id} entry={e} links={links} />)}
    </section>
  );
}

function Contact({ items, vertical }: { items: ResolvedContact[]; vertical?: boolean }) {
  if (!items.length) return null;
  return (
    <ul className={`cv-contact${vertical ? " vertical" : ""}`}>
      {items.map((i) => (
        <li key={i.field}>{i.href ? <a href={i.href}>{i.text}</a> : i.text}</li>
      ))}
    </ul>
  );
}

function Entry({ entry, links }: { entry: ResolvedEntry; links: CvLinkStyle }) {
  const link = links === "none" ? "" : entry.link;
  return (
    <div className="cv-entry">
      <div className="cv-entry-head">
        <h3 className="cv-h3">
          {entry.title}
          {link && links === "icon" && (
            <a className="cv-link-icon" href={link} aria-label={`${entry.title} link`} title={link}>
              <LinkIcon />
            </a>
          )}
        </h3>
        {entry.date && <span className="cv-date">{entry.date}</span>}
      </div>
      {(entry.subtitle || (link && links === "text")) && (
        <div className="cv-sub">
          {entry.subtitle}
          {link && links === "text" && (
            <>
              {entry.subtitle && <span className="cv-sep"> | </span>}
              <a className="cv-link-text" href={link}>
                {prettyUrl(link)}
              </a>
            </>
          )}
        </div>
      )}
      {entry.text && <p className="cv-text">{entry.text}</p>}
      {entry.bullets.length > 0 && (
        <ul className="cv-bullets">
          {entry.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Small "external link" glyph; inline SVG so it prints crisply and needs no icon font. */
function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" width="0.85em" height="0.85em" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
    </svg>
  );
}
