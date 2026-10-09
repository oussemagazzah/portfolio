import { notFound } from "next/navigation";
import { requireAdmin } from "./auth";
import type { TableName } from "./admin-schema";

/** Loads a single row for an editor page; `id === "new"` returns null. */
export async function loadRow<T>(table: TableName, id: string): Promise<T | null> {
  if (id === "new") return null;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  return data as T;
}

export async function loadRows<T>(table: TableName): Promise<T[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from(table).select("*").order("sort_order").order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}
