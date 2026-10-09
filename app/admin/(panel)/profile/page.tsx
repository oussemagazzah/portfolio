import { saveProfile } from "@/app/admin/actions";
import { ActionForm, Field, SubmitButton, TagInput, UploadField } from "@/components/admin/Fields";
import { PageHeader } from "@/components/admin/ItemList";
import { requireAdmin } from "@/lib/auth";
import { seed } from "@/lib/seed";
import type { Profile } from "@/lib/types";

export default async function ProfilePage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("profile").select("*").eq("id", 1).maybeSingle();
  const p: Profile = data ?? seed.profile;

  return (
    <>
      <PageHeader title="Profile" description="Hero, About, contact details and social links." />
      <ActionForm action={saveProfile} successMessage="Profile saved. The public site has been updated.">
        <section className="a-card">
          <h2>Hero</h2>
          <div className="a-grid">
            <Field label="Name *">
              <input className="a-input" name="name" defaultValue={p.name} required />
            </Field>
            <Field label="Greeting">
              <input className="a-input" name="greeting" defaultValue={p.greeting} />
            </Field>
            <Field label="Rotating titles" hint="Typed out one after another in the hero" wide>
              <TagInput name="roles" defaultValue={p.roles} placeholder="e.g. AI/ML Engineer, then Enter" />
            </Field>
            <Field label="Intro" wide>
              <textarea className="a-input" name="hero_description" rows={3} defaultValue={p.hero_description} />
            </Field>
            <Field label="Profile photo" wide>
              <UploadField name="avatar_url" defaultValue={p.avatar_url} folder="profile" />
            </Field>
          </div>
        </section>

        <section className="a-card">
          <h2>About</h2>
          <div className="a-grid">
            <Field label="Headline" wide>
              <input className="a-input" name="about_title" defaultValue={p.about_title} />
            </Field>
            <Field label="Text" hint="Leave a blank line between paragraphs" wide>
              <textarea className="a-input" name="about_text" rows={7} defaultValue={p.about_text} />
            </Field>
            <Field label="About image" wide>
              <UploadField name="about_image_url" defaultValue={p.about_image_url} folder="profile" />
            </Field>
            <Field label="Internships (stat)">
              <input className="a-input" type="number" min={0} name="internships_count" defaultValue={p.internships_count} />
            </Field>
            <Field label="Projects (stat)" hint="Leave empty to count projects shown on the site">
              <input className="a-input" type="number" min={0} name="projects_count" defaultValue={p.projects_count ?? ""} />
            </Field>
          </div>
        </section>

        <section className="a-card">
          <h2>Resume</h2>
          <Field label="Resume PDF" wide>
            <UploadField name="resume_url" defaultValue={p.resume_url} folder="resume" accept="application/pdf" preview={false} />
          </Field>
        </section>

        <section className="a-card">
          <h2>Contact & social</h2>
          <div className="a-grid">
            <Field label="Email">
              <input className="a-input" type="email" name="email" defaultValue={p.email ?? ""} />
            </Field>
            <Field label="Phone">
              <input className="a-input" name="phone" defaultValue={p.phone ?? ""} />
            </Field>
            <Field label="Location" wide>
              <input className="a-input" name="location" defaultValue={p.location ?? ""} />
            </Field>
            <Field label="GitHub">
              <input className="a-input" type="url" name="github_url" defaultValue={p.github_url ?? ""} />
            </Field>
            <Field label="LinkedIn">
              <input className="a-input" type="url" name="linkedin_url" defaultValue={p.linkedin_url ?? ""} />
            </Field>
            <Field label="Facebook">
              <input className="a-input" type="url" name="facebook_url" defaultValue={p.facebook_url ?? ""} />
            </Field>
            <Field label="X / Twitter">
              <input className="a-input" type="url" name="twitter_url" defaultValue={p.twitter_url ?? ""} />
            </Field>
          </div>
        </section>

        <section className="a-card">
          <h2>Section subtitles</h2>
          <div className="a-grid">
            <Field label="Projects" wide>
              <input className="a-input" name="projects_subtitle" defaultValue={p.projects_subtitle} />
            </Field>
            <Field label="Contact" wide>
              <input className="a-input" name="contact_subtitle" defaultValue={p.contact_subtitle} />
            </Field>
          </div>
        </section>

        <div className="a-form-actions a-sticky-actions">
          <SubmitButton>Save profile</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
