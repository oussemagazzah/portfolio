import { notFound } from "next/navigation";
import CvBuilder from "@/components/admin/CvBuilder";
import { loadCv } from "@/lib/cv-data";
import { getPortfolio } from "@/lib/data";

export default async function CvEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [cv, data] = await Promise.all([loadCv(id), getPortfolio()]);
  if (!cv) notFound();
  return <CvBuilder data={data} cv={cv} siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? ""} />;
}
