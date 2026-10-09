"use server";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/server";

export type ContactState = { status: "idle" | "success" | "error"; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Honeypot: bots fill every field, people never see this one.
  if (formData.get("website")) return { status: "success", message: "Thanks! Your message has been sent." };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name || !email || !message) return { status: "error", message: "Please fill in all required fields." };
  if (!EMAIL_RE.test(email)) return { status: "error", message: "Please enter a valid email address." };
  if (name.length > 200 || subject.length > 300 || message.length > 5000)
    return { status: "error", message: "Your message is too long." };
  if (!isSupabaseConfigured) return { status: "error", message: "Messaging isn't set up yet. Please email me directly." };

  const { error } = await createPublicClient()
    .from("messages")
    .insert({ name, email, subject: subject || null, message });

  if (error) {
    console.error("Failed to save contact message:", error.message);
    return { status: "error", message: "Something went wrong. Please email me directly." };
  }
  return { status: "success", message: "Thanks! Your message has been sent." };
}
