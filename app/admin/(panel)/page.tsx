import Link from "next/link";
import { PageHeader } from "@/components/admin/ItemList";
import { requireAdmin } from "@/lib/auth";

export default async function Dashboard() {
  const { supabase } = await requireAdmin();
  const count = (table: string, filter?: [string, boolean]) => {
    const q = supabase.from(table).select("id", { count: "exact", head: true });
    return (filter ? q.eq(filter[0], filter[1]) : q).then((r) => r.count ?? 0);
  };

  const [projects, experiences, certifications, skills, unread, recent] = await Promise.all([
    count("projects"),
    count("experiences"),
    count("certifications"),
    count("skill_categories"),
    count("messages", ["read", false]),
    supabase.from("messages").select("id, name, subject, created_at, read").order("created_at", { ascending: false }).limit(5),
  ]);

  const cards = [
    { href: "/admin/projects", label: "Projects", value: projects, icon: "fas fa-folder-open" },
    { href: "/admin/experience", label: "Timeline entries", value: experiences, icon: "fas fa-briefcase" },
    { href: "/admin/certifications", label: "Certifications", value: certifications, icon: "fas fa-certificate" },
    { href: "/admin/skills", label: "Skill groups", value: skills, icon: "fas fa-layer-group" },
    { href: "/admin/messages", label: "Unread messages", value: unread, icon: "fas fa-inbox" },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Changes you save here go live on your site immediately."
        action={
          <a href="/" target="_blank" rel="noreferrer" className="a-btn">
            <i className="fas fa-external-link-alt"></i> View site
          </a>
        }
      />
      <div className="a-stats">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="a-stat">
            <i className={c.icon}></i>
            <strong>{c.value}</strong>
            <span>{c.label}</span>
          </Link>
        ))}
      </div>

      <div className="a-quick">
        <Link href="/admin/projects/new" className="a-btn a-btn-primary">
          <i className="fas fa-plus"></i> Add project
        </Link>
        <Link href="/admin/experience/new" className="a-btn">
          <i className="fas fa-plus"></i> Add experience
        </Link>
        <Link href="/admin/certifications/new" className="a-btn">
          <i className="fas fa-plus"></i> Add certification
        </Link>
        <Link href="/admin/profile" className="a-btn">
          <i className="fas fa-user"></i> Edit profile
        </Link>
      </div>

      <section className="a-card">
        <h2>Recent messages</h2>
        {recent.data?.length ? (
          <ul className="a-recent">
            {recent.data.map((m) => (
              <li key={m.id}>
                <Link href="/admin/messages">
                  {!m.read && <span className="a-dot" aria-label="unread" />}
                  <strong>{m.name}</strong>
                  <span className="a-muted">{m.subject || "(no subject)"}</span>
                  <time className="a-muted">{new Date(m.created_at).toLocaleDateString("en-GB")}</time>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="a-muted">No messages yet.</p>
        )}
      </section>
    </>
  );
}
