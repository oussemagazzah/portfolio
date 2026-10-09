"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import type { FormState } from "@/app/admin/actions";

export function SubmitButton({ children = "Save" }: { children?: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="a-btn a-btn-primary" disabled={pending}>
      {pending ? "Saving…" : children}
    </button>
  );
}

/** Wraps a server action form and shows its error / success state. */
export function ActionForm({
  action,
  children,
  successMessage,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  successMessage?: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="a-form">
      {state.error && <div className="a-alert a-alert-error">{state.error}</div>}
      {state.ok && successMessage && <div className="a-alert a-alert-success">{successMessage}</div>}
      {children}
    </form>
  );
}

export function Field({
  label,
  hint,
  children,
  wide,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={`a-field${wide ? " a-field-wide" : ""}`}>
      <span className="a-label">{label}</span>
      {children}
      {hint && <span className="a-hint">{hint}</span>}
    </label>
  );
}

export function TagInput({ name, defaultValue = [], placeholder }: { name: string; defaultValue?: string[]; placeholder?: string }) {
  const [tags, setTags] = useState<string[]>(defaultValue);
  const [draft, setDraft] = useState("");

  const add = (value: string) => {
    const parts = value.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) setTags((t) => [...t, ...parts.filter((p) => !t.includes(p))]);
    setDraft("");
  };

  return (
    <div className="a-tags">
      <input type="hidden" name={name} value={JSON.stringify(tags)} />
      {tags.map((tag, i) => (
        <span className="a-tag" key={tag}>
          {i > 0 && (
            <button type="button" aria-label={`Move ${tag} left`} onClick={() => setTags((t) => swap(t, i, i - 1))}>
              ‹
            </button>
          )}
          {tag}
          <button type="button" aria-label={`Remove ${tag}`} onClick={() => setTags((t) => t.filter((x) => x !== tag))}>
            ×
          </button>
        </span>
      ))}
      <input
        className="a-tags-input"
        value={draft}
        placeholder={placeholder ?? "Type and press Enter"}
        onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && tags.length) {
            setTags((t) => t.slice(0, -1));
          }
        }}
        onBlur={() => draft && add(draft)}
      />
    </div>
  );
}

function swap<T>(arr: T[], a: number, b: number) {
  const copy = [...arr];
  [copy[a], copy[b]] = [copy[b], copy[a]];
  return copy;
}

/** URL field with an upload button that stores the file in the "portfolio" Supabase bucket. */
export function UploadField({
  name,
  defaultValue,
  folder,
  accept = "image/*",
  preview = true,
}: {
  name: string;
  defaultValue?: string | null;
  folder: string;
  accept?: string;
  preview?: boolean;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [status, setStatus] = useState<{ busy: boolean; error?: string }>({ busy: false });
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    if (file.size > 10 * 1024 * 1024) {
      setStatus({ busy: false, error: "File must be under 10 MB." });
      return;
    }
    setStatus({ busy: true });
    const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
    const base = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
    const path = `${folder}/${Date.now()}-${base || "file"}.${ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("portfolio").upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type || undefined,
    });
    if (error) {
      setStatus({ busy: false, error: error.message });
      return;
    }
    setUrl(supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl);
    setStatus({ busy: false });
  }

  return (
    <div className="a-upload">
      {preview && url && <img className="a-upload-preview" src={url} alt="" />}
      <div className="a-upload-row">
        <input className="a-input" name={name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… or /assets/…" />
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
        <button type="button" className="a-btn" disabled={status.busy} onClick={() => fileRef.current?.click()}>
          {status.busy ? "Uploading…" : "Upload"}
        </button>
        {url && (
          <button type="button" className="a-btn a-btn-ghost" onClick={() => setUrl("")}>
            Clear
          </button>
        )}
      </div>
      {status.error && <span className="a-hint a-hint-error">{status.error}</span>}
    </div>
  );
}

/** A small form that asks for confirmation before running a destructive server action. */
export function ConfirmButton({
  action,
  fields,
  message,
  children,
  className = "a-btn a-btn-danger",
}: {
  action: (form: FormData) => Promise<void>;
  fields: Record<string, string>;
  message: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
