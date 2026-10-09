import { notFound } from "next/navigation";
import CvDocument from "@/components/cv/CvDocument";
import PrintControls from "@/components/cv/PrintControls";
import { loadCv } from "@/lib/cv-data";
import { getPortfolio } from "@/lib/data";

export default async function CvPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ auto?: string }>;
}) {
  const [{ id }, { auto }] = await Promise.all([params, searchParams]);
  const [cv, data] = await Promise.all([loadCv(id), getPortfolio()]);
  if (!cv) notFound();
  return (
    <div className="cv-page-shell">
      <PrintControls
        auto={auto === "1"}
        fileName={`${data.profile.name.replace(/\s+/g, "_")}_CV`}
        back={`/admin/cv/${id}`}
        paper={cv.settings.paper}
      />
      <CvDocument data={data} settings={cv.settings} />
    </div>
  );
}
