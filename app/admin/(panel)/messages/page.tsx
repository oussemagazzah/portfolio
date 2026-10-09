import { deleteMessage, setMessageRead } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/Fields";
import { PageHeader } from "@/components/admin/ItemList";
import { requireAdmin } from "@/lib/auth";
import type { Message } from "@/lib/types";

const dateFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default async function MessagesPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("messages").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const messages = (data ?? []) as Message[];

  return (
    <>
      <PageHeader title="Messages" description="Sent from the contact form on your site." />
      {messages.length === 0 && (
        <div className="a-empty">
          <p>No messages yet.</p>
        </div>
      )}
      <ul className="a-messages">
        {messages.map((m) => (
          <li key={m.id} className={`a-message${m.read ? "" : " unread"}`}>
            <div className="a-message-head">
              <div>
                <strong>{m.name}</strong> <span className="a-muted">&lt;{m.email}&gt;</span>
                {!m.read && <em className="a-pill">New</em>}
              </div>
              <time className="a-muted">{dateFmt.format(new Date(m.created_at))}</time>
            </div>
            {m.subject && <div className="a-message-subject">{m.subject}</div>}
            <p className="a-message-body">{m.message}</p>
            <div className="a-message-actions">
              <a
                className="a-btn a-btn-primary"
                href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + (m.subject || "Your message"))}`}
              >
                <i className="fas fa-reply"></i> Reply
              </a>
              <form action={setMessageRead}>
                <input type="hidden" name="_id" value={m.id} />
                <input type="hidden" name="read" value={String(!m.read)} />
                <button className="a-btn">{m.read ? "Mark unread" : "Mark read"}</button>
              </form>
              <ConfirmButton action={deleteMessage} fields={{ _id: m.id }} message="Delete this message?">
                <i className="fas fa-trash"></i> Delete
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
