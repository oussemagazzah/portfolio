"use client";

import { useEffect, useState } from "react";

const links = [
  { href: "#about", label: "About" },
  { href: "#skills", label: "Skills" },
  { href: "#projects", label: "Projects" },
  { href: "#experience", label: "Experience" },
  { href: "#certifications", label: "Certifications" },
  { href: "#contact", label: "Contact" },
];

export default function Navbar({ name, resumeUrl }: { name: string; resumeUrl: string | null }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.getAttribute("data-theme") !== "light");
    const onScroll = () => setScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function toggleTheme(checked: boolean) {
    const theme = checked ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {}
    setDark(checked);
  }

  return (
    <nav className={`navbar${scrolled ? " scrolled" : ""}`}>
      <div className="container">
        <h1 id="logo">
          <a href="#hero">
            <img src="/assets/logo.png" alt={name} />
          </a>
        </h1>
        <ul className={`nav-menu${open ? " active" : ""}`}>
          {links.map((l) => (
            <li key={l.href}>
              <a className="nav-link" href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </a>
            </li>
          ))}
          {resumeUrl && (
            <li>
              <a className="nav-link btn btn-primary" href={resumeUrl} target="_blank" rel="noreferrer">
                Resume <i className="fas fa-arrow-right"></i>
              </a>
            </li>
          )}
          <li className="theme-switch">
            <input type="checkbox" id="switch" checked={dark} onChange={(e) => toggleTheme(e.target.checked)} />
            <label className="toggle-icons" htmlFor="switch" aria-label="Toggle dark mode">
              <img className="moon" src="/assets/moon.svg" alt="dark" />
              <img className="sun" src="/assets/sun.svg" alt="light" />
            </label>
          </li>
        </ul>
        <button
          type="button"
          className={`hamburger${open ? " active" : ""}`}
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="bar"></span>
          <span className="bar"></span>
          <span className="bar"></span>
        </button>
      </div>
    </nav>
  );
}
