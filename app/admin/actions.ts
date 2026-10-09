"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isTableName, parseFields, profileFields, tables, type TableName } from "@/lib/admin-schema";
import { createClient } from "@/lib/supabase/server";
import { defaultCvSettings, normalizeCvSettings, type CvSettings } from "@/lib/cv";

export type FormState = { error?: string; ok?: boolean };

function table(name: string): TableName {
  if (!isTableName(name)) throw new Error("Unknown table");
  return name;
}

function refresh(name?: TableName) {
  revalidatePath("/");
  revalidatePath("/cv");
  revalidatePath("/admin", "layout");
  if (name) revalidatePath(tables[name].path);
}

export async function saveRow(_prev: FormState, form: FormData): Promise<FormState> {
  const name = table(String(form.get("_table")));
  const id = String(form.get("_id") ?? "");
  const { supabase } = await requireAdmin();

  let row: Record<string, unknown>;
  try {
    row = parseFields(tables[name].fields, form);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (!row.title) return { error: "Title is required." };

  if (id) {
    const { error } = await supabase.from(name).update(row).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data: last } = await supabase
      .from(name)
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase.from(name).insert({ ...row, sort_order: (last?.sort_order ?? -1) + 1 });
    if (error) return { error: error.message };
  }

  refresh(name);
  redirect(`${tables[name].path}?saved=1`);
}

export async function deleteRow(form: FormData) {
  const name = table(String(form.get("_table")));
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from(name).delete().eq("id", String(form.get("_id")));
  if (error) throw new Error(error.message);
  refresh(name);
}

export async function moveRow(form: FormData) {
  const name = table(String(form.get("_table")));
  const id = String(form.get("_id"));
  const direction = form.get("direction") === "up" ? -1 : 1;
  const { supabase } = await requireAdmin();

  const { data: rows, error } = await supabase.from(name).select("id").order("sort_order").order("created_at");
  if (error) throw new Error(error.message);

  const ids = rows.map((r) => r.id as string);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];

  // Rewrite every position so gaps or duplicate sort_order values self-heal.
  await Promise.all(ids.map((rowId, i) => supabase.from(name).update({ sort_order: i }).eq("id", rowId)));
  refresh(name);
}

export async function togglePublished(form: FormData) {
  const name = table(String(form.get("_table")));
  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from(name)
    .update({ published: form.get("published") !== "true" })
    .eq("id", String(form.get("_id")));
  if (error) throw new Error(error.message);
  refresh(name);
}

export async function saveProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  let row: Record<string, unknown>;
  try {
    row = parseFields(profileFields, form);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (!row.name) return { error: "Name is required." };

  const { error } = await supabase.from("profile").upsert({ id: 1, ...row, updated_at: new Date().toISOString() });
  if (error) return { error: error.message };

  refresh();
  revalidatePath("/admin/profile");
  return { ok: true };
}

export async function setMessageRead(form: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from("messages")
    .update({ read: form.get("read") === "true" })
    .eq("id", String(form.get("_id")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}

export async function deleteMessage(form: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("messages").delete().eq("id", String(form.get("_id")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// CV builder
// ---------------------------------------------------------------------------

const MISSING_CV_TABLE =
  "The CV table doesn't exist yet. Run supabase/migrations/20261010000000_cv.sql in the Supabase SQL Editor.";

function cvError(message: string) {
  return message.includes("cvs") ? MISSING_CV_TABLE : message;
}

function refreshCv(id?: string) {
  revalidatePath("/");
  revalidatePath("/cv");
  revalidatePath("/admin/cv");
  if (id) revalidatePath(`/admin/cv/${id}`);
}

export async function saveCv(id: string, name: string, settings: CvSettings): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from("cvs")
    .update({
      name: name.trim().slice(0, 120) || "Untitled CV",
      settings: normalizeCvSettings(settings),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: cvError(error.message) };
  refreshCv(id);
  return { ok: true };
}

export async function createCv(form: FormData) {
  const { supabase } = await requireAdmin();
  const fromId = String(form.get("from") ?? "");
  let name = String(form.get("name") ?? "").trim() || "New CV";
  let settings: CvSettings = defaultCvSettings;

  if (fromId) {
    const { data: source } = await supabase.from("cvs").select("name, settings").eq("id", fromId).maybeSingle();
    if (source) {
      name = `${source.name} (copy)`;
      settings = normalizeCvSettings(source.settings);
    }
  }

  const { data, error } = await supabase.from("cvs").insert({ name, settings }).select("id").single();
  if (error) throw new Error(cvError(error.message));
  refreshCv();
  redirect(`/admin/cv/${data.id}`);
}

export async function deleteCv(form: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("cvs").delete().eq("id", String(form.get("_id")));
  if (error) throw new Error(cvError(error.message));
  refreshCv();
}

/** Makes one CV the public /cv page (or unpublishes it). Only one CV can be public. */
export async function setPublicCv(id: string, makePublic: boolean): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (makePublic) {
    const { error } = await supabase.from("cvs").update({ is_public: false }).eq("is_public", true).neq("id", id);
    if (error) return { error: cvError(error.message) };
  }
  const { error } = await supabase.from("cvs").update({ is_public: makePublic }).eq("id", id);
  if (error) return { error: cvError(error.message) };
  refreshCv(id);
  return { ok: true };
}

export async function togglePublicCv(form: FormData) {
  const result = await setPublicCv(String(form.get("_id")), form.get("public") === "true");
  if (result.error) throw new Error(result.error);
}
