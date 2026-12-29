import type { Certification, Experience, Profile, Project, SkillCategory } from "@/lib/types";
import ContactForm from "./ContactForm";
import PixelStage from "./pixel/PixelStage";

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="section-header fade-up">
      <h2>
        <span className="split-text">{title}</span>
      </h2>
      <div className="divider"></div>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

function socialLinks(p: Profile) {
  return [
    { href: p.github_url, icon: "fab fa-github", label: "GitHub", img: "/assets/github-icon.svg" },
    { href: p.linkedin_url, icon: "fab fa-linkedin-in", label: "LinkedIn", img: "/assets/linkedin-icon.svg" },
    { href: p.facebook_url, icon: "fab fa-facebook-f", label: "Facebook", img: "/assets/facebook-icon.svg" },
    { href: p.twitter_url, icon: "fab fa-twitter", label: "Twitter", img: "/assets/twitter-icon.svg" },
  ].filter((s): s is typeof s & { href: string } => Boolean(s.href));
}

export function Hero({ profile }: { profile: Profile }) {
  return (
    <section id="hero">
      <div className="container header-container">
        <div className="hero-content">
          <div className="hero-text">
            <p className="hero-greeting">{profile.greeting}</p>
            <h1 className="hero-name">{profile.name}</h1>
            <h2 className="hero-title">
              <span className="typed-text" data-words={JSON.stringify(profile.roles)}></span>
              <span className="cursor">&nbsp;</span>
            </h2>
            <p className="hero-description">{profile.hero_description}</p>
            <div className="hero-actions">
              <a href="#projects" className="uiverse-btn hero-btn">
                <span>View My Work</span>
                <div className="hoverEffect">
                  <div></div>
                </div>
              </a>
              {profile.email && (
                <a href={`mailto:${profile.email}`} className="btn btn-outline">
                  Let&apos;s Talk
                </a>
              )}
            </div>
            <div className="hero-social">
              {socialLinks(profile).map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}>
                  <i className={s.icon}></i>
                </a>
              ))}
            </div>
          </div>
          {profile.avatar_url && (
            <div className="hero-image">
              <div className="hero-image-wrapper">
                <div className="hero-image-inner">
                  <img className="profile-image" src={profile.avatar_url} alt={profile.name} />
                  <div className="hero-image-bg"></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <PixelStage />
    </section>
  );
}

export function About({
  profile,
  projectCount,
  certCount,
}: {
  profile: Profile;
  projectCount: number;
  certCount: number;
}) {
  const stats = [
    { label: "Internships", value: profile.internships_count },
    { label: "Projects", value: profile.projects_count ?? projectCount },
    { label: "Certifications", value: certCount },
  ];
  return (
    <section id="about" className="section">
      <div className="container">
        <SectionHeader title="About Me" />
        <div className="about-content fade-in">
          {profile.about_image_url && (
            <div className="about-image">
              <img src={profile.about_image_url} alt={`About ${profile.name}`} />
            </div>
          )}
          <div className="about-text">
            <h3>{profile.about_title}</h3>
            {profile.about_text
              .split(/\n\s*\n/)
              .filter(Boolean)
              .map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            <div className="about-stats">
              {stats.map((s) => (
                <div className="stat" key={s.label}>
                  <span className="stat-number" data-count={s.value}>
                    0
                  </span>
                  <span className="stat-label">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Skills({ skills }: { skills: SkillCategory[] }) {
  if (!skills.length) return null;
  return (
    <section id="skills" className="section bg-alt">
      <div className="container">
        <SectionHeader title="Skills & Expertise" />
        <div className="skills-content fade-in">
          {skills.map((cat) => (
            <div className="skill-category" key={cat.id}>
              <div className="skill-category-header">
                <div className="skill-category-icon">
                  <i className={cat.icon}></i>
                </div>
                <div>
                  <h3>{cat.title}</h3>
                  <span className="skill-category-sub">{cat.subtitle}</span>
                </div>
              </div>
              <div className="skill-chips">
                {cat.skills.map((s) => (
                  <span className="skill-chip" key={s}>
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Projects({
  projects,
  subtitle,
  githubUrl,
}: {
  projects: Project[];
  subtitle: string;
  githubUrl: string | null;
}) {
  return (
    <section id="projects" className="section">
      <div className="container">
        <SectionHeader title="Featured Projects" subtitle={subtitle} />
        {projects.length === 0 && <p className="empty-state">Projects coming soon.</p>}
        <div className="project-grid fade-in">
          {projects.map((p, i) => (
            <div className={`project-card${p.featured ? " project-featured" : ""}`} key={p.id}>
              <div
                className={`project-thumb${p.image_url ? "" : " no-image"}`}
                style={p.image_url ? { backgroundImage: `url("${encodeURI(p.image_url)}")` } : undefined}
              >
                {!p.image_url && <i className="fas fa-code"></i>}
                <span className="project-index">{String(i + 1).padStart(2, "0")}</span>
                {p.tag && <span className="project-tag">{p.tag}</span>}
                {(p.github_url || p.live_url) && (
                  <div className="project-overlay">
                    <div className="project-links">
                      {p.github_url && (
                        <a href={p.github_url} target="_blank" rel="noreferrer" aria-label={`${p.title} source code`}>
                          <i className="fab fa-github"></i>
                        </a>
                      )}
                      {p.live_url && (
                        <a href={p.live_url} target="_blank" rel="noreferrer" aria-label={`${p.title} live demo`}>
                          <i className="fas fa-external-link-alt"></i>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className="project-details">
                <h3>{p.title}</h3>
                <p>{p.description}</p>
                <div className="project-tech">
                  {p.tech.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        {githubUrl && (
          <div className="section-footer fade-in">
            <a href={githubUrl} target="_blank" rel="noreferrer" className="uiverse-btn">
              <span>
                See More on GitHub <i className="fas fa-arrow-right"></i>
              </span>
              <div className="hoverEffect">
                <div></div>
              </div>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

export function ExperienceTimeline({ experiences }: { experiences: Experience[] }) {
  if (!experiences.length) return null;
  return (
    <section id="experience" className="section bg-alt">
      <div className="container">
        <SectionHeader title="Experience & Education" />
        <div className="timeline fade-in">
          {experiences.map((e) => (
            <div className="timeline-item" key={e.id}>
              <div className="timeline-icon">
                <i className={e.kind === "education" ? "fas fa-graduation-cap" : "fas fa-briefcase"}></i>
              </div>
              <div className="timeline-content">
                <span className="timeline-date">{e.date_range}</span>
                <h3>{e.title}</h3>
                <h4>{e.organization}</h4>
                <p>{e.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Certifications({ certifications }: { certifications: Certification[] }) {
  if (!certifications.length) return null;
  return (
    <section id="certifications" className="section">
      <div className="container">
        <SectionHeader title="Certifications" />
        <div className="cert-grid fade-in">
          {certifications.map((c) => (
            <div className="cert-card" key={c.id}>
              <div className="cert-icon">
                {c.image_url ? <img src={c.image_url} alt={c.title} /> : <i className="fas fa-certificate"></i>}
              </div>
              <h3>{c.title}</h3>
              <p>{c.issuer}</p>
              {c.credential_url && (
                <a className="cert-link" href={c.credential_url} target="_blank" rel="noreferrer">
                  View credential <i className="fas fa-external-link-alt"></i>
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact({ profile }: { profile: Profile }) {
  const socials = socialLinks(profile);
  return (
    <section id="contact" className="section">
      <div className="container">
        <SectionHeader title="Get In Touch" subtitle={profile.contact_subtitle} />
        <div className="contact-content fade-in">
          <div className="contact-info">
            {profile.email && (
              <div className="contact-item">
                <i className="fas fa-envelope"></i>
                <div>
                  <h4>Email</h4>
                  <a href={`mailto:${profile.email}`}>{profile.email}</a>
                </div>
              </div>
            )}
            {profile.phone && (
              <div className="contact-item">
                <i className="fas fa-phone-alt"></i>
                <div>
                  <h4>Phone</h4>
                  <a href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}>{profile.phone}</a>
                </div>
              </div>
            )}
            {profile.location && (
              <div className="contact-item">
                <i className="fas fa-map-marker-alt"></i>
                <div>
                  <h4>Location</h4>
                  <p>{profile.location}</p>
                </div>
              </div>
            )}
            {socials.length > 0 && (
              <div className="contact-item">
                <i className="fas fa-globe"></i>
                <div>
                  <h4>Social</h4>
                  <div className="contact-social">
                    {socials.map((s) => (
                      <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}>
                        <i className={s.icon}></i>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          <ContactForm fallbackEmail={profile.email} />
        </div>
      </div>
    </section>
  );
}

export function Footer({ profile }: { profile: Profile }) {
  return (
    <footer id="footer">
      <div className="container">
        <div className="footer-content">
          {profile.email && (
            <a href={`mailto:${profile.email}`} className="footer-email">
              {profile.email}
            </a>
          )}
          <div className="footer-social">
            {socialLinks(profile).map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}>
                <img src={s.img} alt={s.label} />
              </a>
            ))}
          </div>
          <p>
            &copy; {new Date().getFullYear()} {profile.name}. All rights reserved.
          </p>
          <p>
            Pixel effects by{" "}
            <a href="/licenses/pixelfx.txt" target="_blank" rel="license">
              pixelfx
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
