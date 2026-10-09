import { cache } from "react";
import { normalizeCvSettings, type CvRecord } from "./cv";
import { requireAdmin } from "./auth";
import { isSupabaseConfigured } from "./supabase/env";
import { createPublicClient } from "./supabase/server";

function toRecord(row: { id: string; name: string; settings: unknown; is_public: boolean; updated_at: string }): CvRecord {
  return { ...row, settings: normalizeCvSettings(row.settings) };
}

/** The CV published at /cv, if any. */
export const getPublicCv = cache(async (): Promise<CvRecord | null> => {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await createPublicClient()
    .from("cvs")
    .select("id, name, settings, is_public, updated_at")
    .eq("is_public", true)
    .maybeSingle();
  if (error) {
    // Most likely the CV migration hasn't been applied yet.
    console.error("Failed to load public CV:", error.message);
    return null;
  }
  return data ? toRecord(data) : null;
});

export async function listCvs(): Promise<{ cvs: CvRecord[]; error?: string }> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("cvs")
    .select("id, name, settings, is_public, updated_at")
    .order("created_at");
  if (error) return { cvs: [], error: error.message };
  return { cvs: data.map(toRecord) };
}

export async function loadCv(id: string): Promise<CvRecord | null> {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("cvs")
    .select("id, name, settings, is_public, updated_at")
    .eq("id", id)
    .maybeSingle();
  return data ? toRecord(data) : null;
}
