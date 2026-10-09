import Link from "next/link";
import ItemList, { PageHeader, SavedNotice } from "@/components/admin/ItemList";
import { loadRows } from "@/lib/admin-load";
import type { Experience } from "@/lib/types";

export default async function ExperiencePage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [rows, { saved }] = await Promise.all([loadRows<Experience>("experiences"), searchParams]);
  return (
    <>
      <PageHeader
        title="Experience & Education"
        description="Timeline entries, top to bottom."
        action={
          <Link href="/admin/experience/new" className="a-btn a-btn-primary">
            <i className="fas fa-plus"></i> New entry
          </Link>
        }
      />
      <SavedNotice show={!!saved} />
      <ItemList
        table="experiences"
        noun="entry"
        items={rows.map((e) => ({
          id: e.id,
          title: e.title,
          subtitle: [e.organization, e.date_range].filter(Boolean).join(" · "),
          icon: e.kind === "education" ? "fas fa-graduation-cap" : "fas fa-briefcase",
          published: e.published,
          badges: [e.kind === "education" ? "Education" : "Work"],
        }))}
      />
    </>
  );
}
