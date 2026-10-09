import Link from "next/link";
import { saveRow } from "@/app/admin/actions";
import { ActionForm, Field, SubmitButton, UploadField } from "@/components/admin/Fields";
import { PageHeader } from "@/components/admin/ItemList";
import { loadRow } from "@/lib/admin-load";
import type { Certification } from "@/lib/types";

export default async function CertificationEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await loadRow<Certification>("certifications", id);

  return (
    <>
      <PageHeader title={c ? `Edit: ${c.title}` : "New certification"} />
      <ActionForm action={saveRow}>
        <input type="hidden" name="_table" value="certifications" />
        <input type="hidden" name="_id" value={c?.id ?? ""} />
        <div className="a-grid">
          <Field label="Title *">
            <input className="a-input" name="title" defaultValue={c?.title} required />
          </Field>
          <Field label="Issuer">
            <input className="a-input" name="issuer" defaultValue={c?.issuer} placeholder="e.g. Amazon Web Services" />
          </Field>
          <Field label="Badge / logo" wide>
            <UploadField name="image_url" defaultValue={c?.image_url} folder="certifications" />
          </Field>
          <Field label="Credential URL" hint="Optional link to verify the certificate" wide>
            <input className="a-input" name="credential_url" type="url" defaultValue={c?.credential_url ?? ""} placeholder="https://…" />
          </Field>
          <label className="a-check">
            <input type="checkbox" name="published" defaultChecked={c?.published ?? true} /> Visible on site
          </label>
        </div>
        <div className="a-form-actions">
          <Link href="/admin/certifications" className="a-btn a-btn-ghost">
            Cancel
          </Link>
          <SubmitButton>{c ? "Save changes" : "Create certification"}</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
