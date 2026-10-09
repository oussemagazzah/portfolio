import Link from "next/link";
import { saveRow } from "@/app/admin/actions";
import { ActionForm, Field, SubmitButton, TagInput, UploadField } from "@/components/admin/Fields";
import { PageHeader } from "@/components/admin/ItemList";
import { loadRow } from "@/lib/admin-load";
import type { Project } from "@/lib/types";

export default async function ProjectEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await loadRow<Project>("projects", id);

  return (
    <>
      <PageHeader title={p ? `Edit: ${p.title}` : "New project"} />
      <ActionForm action={saveRow}>
        <input type="hidden" name="_table" value="projects" />
        <input type="hidden" name="_id" value={p?.id ?? ""} />
        <div className="a-grid">
          <Field label="Title *">
            <input className="a-input" name="title" defaultValue={p?.title} required />
          </Field>
          <Field label="Tag" hint="Shown on the card, e.g. AI / ML, Web, Mobile">
            <input className="a-input" name="tag" defaultValue={p?.tag} list="project-tags" />
            <datalist id="project-tags">
              <option value="AI / ML" />
              <option value="Web" />
              <option value="Mobile" />
              <option value="Data" />
            </datalist>
          </Field>
          <Field label="Description" wide>
            <textarea className="a-input" name="description" rows={3} defaultValue={p?.description} />
          </Field>
          <Field label="Technologies" wide>
            <TagInput name="tech" defaultValue={p?.tech} placeholder="e.g. FastAPI, then Enter" />
          </Field>
          <Field label="Cover image" wide>
            <UploadField name="image_url" defaultValue={p?.image_url} folder="projects" />
          </Field>
          <Field label="GitHub URL">
            <input className="a-input" name="github_url" type="url" defaultValue={p?.github_url ?? ""} placeholder="https://github.com/…" />
          </Field>
          <Field label="Live demo URL">
            <input className="a-input" name="live_url" type="url" defaultValue={p?.live_url ?? ""} placeholder="https://…" />
          </Field>
          <label className="a-check">
            <input type="checkbox" name="featured" defaultChecked={p?.featured ?? false} /> Featured (large card)
          </label>
          <label className="a-check">
            <input type="checkbox" name="published" defaultChecked={p?.published ?? true} /> Visible on site
          </label>
        </div>
        <div className="a-form-actions">
          <Link href="/admin/projects" className="a-btn a-btn-ghost">
            Cancel
          </Link>
          <SubmitButton>{p ? "Save changes" : "Create project"}</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
