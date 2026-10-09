import Link from "next/link";
import ItemList, { PageHeader, SavedNotice } from "@/components/admin/ItemList";
import { loadRows } from "@/lib/admin-load";
import type { Certification } from "@/lib/types";

export default async function CertificationsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [rows, { saved }] = await Promise.all([loadRows<Certification>("certifications"), searchParams]);
  return (
    <>
      <PageHeader
        title="Certifications"
        action={
          <Link href="/admin/certifications/new" className="a-btn a-btn-primary">
            <i className="fas fa-plus"></i> New certification
          </Link>
        }
      />
      <SavedNotice show={!!saved} />
      <ItemList
        table="certifications"
        noun="certification"
        items={rows.map((c) => ({
          id: c.id,
          title: c.title,
          subtitle: c.issuer,
          image: c.image_url,
          icon: "fas fa-certificate",
          published: c.published,
          badges: c.credential_url ? ["Credential link"] : [],
        }))}
      />
    </>
  );
}
