"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/admin/actions";

const nav = [
  { href: "/admin", label: "Dashboard", icon: "fas fa-th-large" },
  { href: "/admin/profile", label: "Profile", icon: "fas fa-user" },
  { href: "/admin/projects", label: "Projects", icon: "fas fa-folder-open" },
  { href: "/admin/experience", label: "Experience", icon: "fas fa-briefcase" },
  { href: "/admin/certifications", label: "Certifications", icon: "fas fa-certificate" },
  { href: "/admin/skills", label: "Skills", icon: "fas fa-layer-group" },
  { href: "/admin/cv", label: "CV Builder", icon: "fas fa-file-alt" },
  { href: "/admin/messages", label: "Messages", icon: "fas fa-inbox" },
];

export default function Sidebar({ email, unread }: { email: string; unread: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="a-topbar">
        <button className="a-btn a-btn-ghost" aria-label="Open menu" onClick={() => setOpen(true)}>
          <i className="fas fa-bars"></i>
        </button>
        <span>Portfolio Admin</span>
      </header>
      <aside className={`a-sidebar${open ? " open" : ""}`}>
        <div className="a-brand">
          <img src="/assets/logo.png" alt="" width={28} height={28} />
          <span>Portfolio Admin</span>
          <button className="a-btn a-btn-ghost a-close" aria-label="Close menu" onClick={() => setOpen(false)}>
            <i className="fas fa-times"></i>
          </button>
        </div>
        <nav>
          {nav.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`a-nav-link${active ? " active" : ""}`}
                onClick={() => setOpen(false)}
              >
                <i className={item.icon}></i>
                {item.label}
                {item.href === "/admin/messages" && unread > 0 && <span className="a-badge">{unread}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="a-sidebar-footer">
          <a href="/" target="_blank" rel="noreferrer" className="a-nav-link">
            <i className="fas fa-external-link-alt"></i> View site
          </a>
          <div className="a-user" title={email}>
            {email}
          </div>
          <form action={signOut}>
            <button className="a-btn a-btn-ghost a-btn-block">
              <i className="fas fa-sign-out-alt"></i> Sign out
            </button>
          </form>
        </div>
      </aside>
      {open && <div className="a-scrim" onClick={() => setOpen(false)} />}
    </>
  );
}
