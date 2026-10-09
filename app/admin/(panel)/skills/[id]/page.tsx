import Link from "next/link";
import { saveRow } from "@/app/admin/actions";
import { ActionForm, Field, SubmitButton, TagInput } from "@/components/admin/Fields";
import { PageHeader } from "@/components/admin/ItemList";
import { loadRow } from "@/lib/admin-load";
import type { SkillCategory } from "@/lib/types";

const icons = [
  "fas fa-robot",
  "fas fa-brain",
  "fas fa-chart-line",
  "fas fa-database",
  "fas fa-code",
  "fas fa-cloud",
  "fas fa-server",
  "fas fa-mobile-alt",
  "fas fa-paint-brush",
  "fas fa-tools",
  "fas fa-shield-alt",
  "fas fa-cogs",
];

export default async function SkillEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await loadRow<SkillCategory>("skill_categories", id);
  const current = s?.icon ?? "fas fa-code";

  return (
    <>
      <PageHeader title={s ? `Edit: ${s.title}` : "New skill group"} />
      <ActionForm action={saveRow}>
        <input type="hidden" name="_table" value="skill_categories" />
        <input type="hidden" name="_id" value={s?.id ?? ""} />
        <div className="a-grid">
          <Field label="Title *">
            <input className="a-input" name="title" defaultValue={s?.title} required />
          </Field>
          <Field label="Subtitle">
            <input className="a-input" name="subtitle" defaultValue={s?.subtitle} />
          </Field>
          <div className="a-field a-field-wide">
            <span className="a-label">Icon</span>
            <div className="a-icon-picker">
              {(icons.includes(current) ? icons : [current, ...icons]).map((icon) => (
                <label key={icon} title={icon}>
                  <input type="radio" name="icon" value={icon} defaultChecked={icon === current} />
                  <i className={icon}></i>
                </label>
              ))}
            </div>
          </div>
          <Field label="Skills" wide>
            <TagInput name="skills" defaultValue={s?.skills} placeholder="e.g. Python, then Enter" />
          </Field>
        </div>
        <div className="a-form-actions">
          <Link href="/admin/skills" className="a-btn a-btn-ghost">
            Cancel
          </Link>
          <SubmitButton>{s ? "Save changes" : "Create group"}</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
