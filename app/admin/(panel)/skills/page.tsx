import Link from "next/link";
import ItemList, { PageHeader, SavedNotice } from "@/components/admin/ItemList";
import { loadRows } from "@/lib/admin-load";
import type { SkillCategory } from "@/lib/types";

export default async function SkillsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [rows, { saved }] = await Promise.all([loadRows<SkillCategory>("skill_categories"), searchParams]);
  return (
    <>
      <PageHeader
        title="Skills"
        description="Skill groups shown as cards with chips."
        action={
          <Link href="/admin/skills/new" className="a-btn a-btn-primary">
            <i className="fas fa-plus"></i> New group
          </Link>
        }
      />
      <SavedNotice show={!!saved} />
      <ItemList
        table="skill_categories"
        noun="skill group"
        items={rows.map((s) => ({
          id: s.id,
          title: s.title,
          subtitle: s.skills.join(" · "),
          icon: s.icon,
        }))}
      />
    </>
  );
}
