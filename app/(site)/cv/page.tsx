import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CvDocument from "@/components/cv/CvDocument";
import PrintControls from "@/components/cv/PrintControls";
import { getPublicCv } from "@/lib/cv-data";
import { getPortfolio } from "@/lib/data";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getPortfolio();
  return { title: `${profile.name} — CV`, description: `CV of ${profile.name}, ${profile.roles[0] ?? ""}`.trim() };
}

export default async function PublicCvPage() {
  const [data, cv] = await Promise.all([getPortfolio(), getPublicCv()]);
  if (!cv) notFound();
  return (
    <div className="cv-page-shell">
      <PrintControls fileName={`${data.profile.name.replace(/\s+/g, "_")}_CV`} back="/" paper={cv.settings.paper} />
      <CvDocument data={data} settings={cv.settings} />
    </div>
  );
}
