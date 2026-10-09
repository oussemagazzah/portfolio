import Link from "next/link";
import ItemList, { PageHeader, SavedNotice } from "@/components/admin/ItemList";
import { loadRows } from "@/lib/admin-load";
import type { Project } from "@/lib/types";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [projects, { saved }] = await Promise.all([loadRows<Project>("projects"), searchParams]);
  return (
    <>
      <PageHeader
        title="Projects"
        description="Order here is the order on your site. Featured projects get the large card."
        action={
          <Link href="/admin/projects/new" className="a-btn a-btn-primary">
            <i className="fas fa-plus"></i> New project
          </Link>
        }
      />
      <SavedNotice show={!!saved} />
      <ItemList
        table="projects"
        noun="project"
        items={projects.map((p) => ({
          id: p.id,
          title: p.title,
          subtitle: p.tech.join(" · "),
          image: p.image_url,
          icon: "fas fa-code",
          published: p.published,
          badges: [p.tag, p.featured ? "★ Featured" : ""].filter(Boolean),
        }))}
      />
    </>
  );
}
