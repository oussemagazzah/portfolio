import { cache } from "react";
import { seed } from "./seed";
import { isSupabaseConfigured } from "./supabase/env";
import { createPublicClient } from "./supabase/server";
import type { PortfolioData } from "./types";

/** Loads everything the public site renders. Falls back to the bundled seed content. */
export const getPortfolio = cache(async (): Promise<PortfolioData> => {
  if (!isSupabaseConfigured) return seed;

  const supabase = createPublicClient();
  const byOrder = { ascending: true } as const;
  const [profile, skills, projects, experiences, certifications] = await Promise.all([
    supabase.from("profile").select("*").eq("id", 1).maybeSingle(),
    supabase.from("skill_categories").select("*").order("sort_order", byOrder),
    supabase.from("projects").select("*").eq("published", true).order("sort_order", byOrder),
    supabase.from("experiences").select("*").eq("published", true).order("sort_order", byOrder),
    supabase.from("certifications").select("*").eq("published", true).order("sort_order", byOrder),
  ]);

  const error = [profile, skills, projects, experiences, certifications].find((r) => r.error)?.error;
  if (error) {
    console.error("Failed to load portfolio from Supabase, using seed content:", error.message);
    return seed;
  }

  return {
    profile: profile.data ?? seed.profile,
    skills: skills.data ?? [],
    projects: projects.data ?? [],
    experiences: experiences.data ?? [],
    certifications: certifications.data ?? [],
  };
});
