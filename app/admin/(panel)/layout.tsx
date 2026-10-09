import { requireAdmin } from "@/lib/auth";
import Sidebar from "@/components/admin/Sidebar";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, email } = await requireAdmin();
  const { count } = await supabase.from("messages").select("id", { count: "exact", head: true }).eq("read", false);

  return (
    <div className="a-shell">
      <Sidebar email={email} unread={count ?? 0} />
      <main className="a-main">{children}</main>
    </div>
  );
}
