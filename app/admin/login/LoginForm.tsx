"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm({ notAdmin }: { notAdmin: boolean }) {
  const router = useRouter();
  const [error, setError] = useState(notAdmin ? "This account isn't allowed to manage the portfolio." : "");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const supabase = createClient();
    if (notAdmin) await supabase.auth.signOut();
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form className="a-form" onSubmit={onSubmit}>
      {error && <div className="a-alert a-alert-error">{error}</div>}
      <label className="a-field a-field-wide">
        <span className="a-label">Email</span>
        <input className="a-input" type="email" name="email" autoComplete="username" required />
      </label>
      <label className="a-field a-field-wide">
        <span className="a-label">Password</span>
        <input className="a-input" type="password" name="password" autoComplete="current-password" required />
      </label>
      <button className="a-btn a-btn-primary a-btn-block" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
