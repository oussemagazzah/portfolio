import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "./supabase/env";
import { createClient } from "./supabase/server";

/** Returns a Supabase client for a verified admin, or redirects to the login page. */
export async function requireAdmin() {
  await connection(); // admin pages are always rendered per request
  if (!isSupabaseConfigured) redirect("/admin/login");

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/admin/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login?error=not-admin");

  return { supabase, email: (claims.claims.email as string | undefined) ?? "" };
}
