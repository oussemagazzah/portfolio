import { isSupabaseConfigured } from "@/lib/supabase/env";
import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="a-login">
      <div className="a-login-card">
        <img src="/assets/logo.png" alt="" width={44} height={44} />
        <h1>Portfolio Admin</h1>
        {!isSupabaseConfigured ? (
          <div className="a-alert a-alert-error">
            Supabase isn&apos;t configured. Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (see README).
          </div>
        ) : (
          <LoginForm notAdmin={error === "not-admin"} />
        )}
        <a className="a-muted-link" href="/">
          ← Back to site
        </a>
      </div>
    </main>
  );
}
