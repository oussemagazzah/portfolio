import Link from "next/link";
import { createCv, deleteCv, togglePublicCv } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/Fields";
import { PageHeader } from "@/components/admin/ItemList";
import { listCvs } from "@/lib/cv-data";

const templateNames = { ats: "ATS", classic: "Classic", sidebar: "Sidebar", minimal: "Minimal" };
const dateFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export default async function CvListPage() {
  const { cvs, error } = await listCvs();

  return (
    <>
      <PageHeader
        title="CV Builder"
        description="Keep a main CV and tailored versions for specific jobs. All of them pull from your portfolio data."
        action={
          <form action={createCv}>
            <button className="a-btn a-btn-primary">
              <i className="fas fa-plus"></i> New CV
            </button>
          </form>
        }
      />

      {error && (
        <div className="a-alert a-alert-error">
          The CV table isn&apos;t set up yet. Run <code>supabase/migrations/20261010000000_cv.sql</code> in the Supabase
          SQL Editor, then reload this page.
        </div>
      )}

      {!error && cvs.length === 0 && (
        <div className="a-empty">
          <p>No CVs yet.</p>
          <form action={createCv}>
            <button className="a-btn a-btn-primary">
              <i className="fas fa-plus"></i> Create your first CV
            </button>
          </form>
        </div>
      )}

      <ul className="a-list">
        {cvs.map((cv) => (
          <li key={cv.id} className="a-item">
            <div className="a-thumb">
              <i className="fas fa-file-alt"></i>
            </div>
            <Link href={`/admin/cv/${cv.id}`} className="a-item-body">
              <strong>{cv.name}</strong>
              <span>
                {templateNames[cv.settings.template]} template · {cv.settings.paper === "letter" ? "US Letter" : "A4"} · edited{" "}
                {dateFmt.format(new Date(cv.updated_at))}
              </span>
              {cv.is_public && (
                <span className="a-badges">
                  <em className="a-pill">Public at /cv</em>
                </span>
              )}
            </Link>
            <div className="a-actions">
              <form action={togglePublicCv}>
                <input type="hidden" name="_id" value={cv.id} />
                <input type="hidden" name="public" value={String(!cv.is_public)} />
                <button className="a-icon-btn" title={cv.is_public ? "Unpublish from /cv" : "Publish at /cv"}>
                  <i className={cv.is_public ? "fas fa-globe" : "fas fa-lock"}></i>
                </button>
              </form>
              <form action={createCv}>
                <input type="hidden" name="from" value={cv.id} />
                <button className="a-icon-btn" title="Duplicate — e.g. to tailor for a job">
                  <i className="fas fa-copy"></i>
                </button>
              </form>
              <Link href={`/admin/cv/${cv.id}`} className="a-icon-btn" title="Edit">
                <i className="fas fa-pen"></i>
              </Link>
              <ConfirmButton
                action={deleteCv}
                fields={{ _id: cv.id }}
                message={`Delete "${cv.name}"? This can't be undone.`}
                className="a-icon-btn a-icon-danger"
              >
                <i className="fas fa-trash"></i>
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
