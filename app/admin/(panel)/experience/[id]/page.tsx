import Link from "next/link";
import { saveRow } from "@/app/admin/actions";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Fields";
import { PageHeader } from "@/components/admin/ItemList";
import { loadRow } from "@/lib/admin-load";
import type { Experience } from "@/lib/types";

export default async function ExperienceEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await loadRow<Experience>("experiences", id);

  return (
    <>
      <PageHeader title={e ? `Edit: ${e.title}` : "New timeline entry"} />
      <ActionForm action={saveRow}>
        <input type="hidden" name="_table" value="experiences" />
        <input type="hidden" name="_id" value={e?.id ?? ""} />
        <div className="a-grid">
          <Field label="Type">
            <select className="a-input" name="kind" defaultValue={e?.kind ?? "work"}>
              <option value="work">Work / Internship</option>
              <option value="education">Education</option>
            </select>
          </Field>
          <Field label="Dates" hint="Free text, e.g. 02/2025 – 05/2025 or 2025 – Present">
            <input className="a-input" name="date_range" defaultValue={e?.date_range} />
          </Field>
          <Field label="Title / role *">
            <input className="a-input" name="title" defaultValue={e?.title} required />
          </Field>
          <Field label="Organization" hint="Company or school, optionally with location">
            <input className="a-input" name="organization" defaultValue={e?.organization} />
          </Field>
          <Field label="Description" wide>
            <textarea className="a-input" name="description" rows={5} defaultValue={e?.description} />
          </Field>
          <label className="a-check">
            <input type="checkbox" name="published" defaultChecked={e?.published ?? true} /> Visible on site
          </label>
        </div>
        <div className="a-form-actions">
          <Link href="/admin/experience" className="a-btn a-btn-ghost">
            Cancel
          </Link>
          <SubmitButton>{e ? "Save changes" : "Create entry"}</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
