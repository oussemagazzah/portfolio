import Link from "next/link";
import { deleteRow, moveRow, togglePublished } from "@/app/admin/actions";
import { tables, type TableName } from "@/lib/admin-schema";
import { ConfirmButton } from "./Fields";

export type ListItem = {
  id: string;
  title: string;
  subtitle?: string;
  image?: string | null;
  icon?: string;
  published?: boolean;
  badges?: string[];
};

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="a-page-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function SavedNotice({ show }: { show: boolean }) {
  return show ? <div className="a-alert a-alert-success">Saved. The public site has been updated.</div> : null;
}

export default function ItemList({ table, items, noun }: { table: TableName; items: ListItem[]; noun: string }) {
  const base = tables[table].path;

  if (!items.length) {
    return (
      <div className="a-empty">
        <p>No {noun}s yet.</p>
        <Link href={`${base}/new`} className="a-btn a-btn-primary">
          <i className="fas fa-plus"></i> Add {noun}
        </Link>
      </div>
    );
  }

  return (
    <ul className="a-list">
      {items.map((item, i) => (
        <li key={item.id} className={`a-item${item.published === false ? " is-hidden" : ""}`}>
          <div className="a-order">
            <form action={moveRow}>
              <input type="hidden" name="_table" value={table} />
              <input type="hidden" name="_id" value={item.id} />
              <input type="hidden" name="direction" value="up" />
              <button className="a-icon-btn" disabled={i === 0} aria-label="Move up">
                <i className="fas fa-chevron-up"></i>
              </button>
            </form>
            <form action={moveRow}>
              <input type="hidden" name="_table" value={table} />
              <input type="hidden" name="_id" value={item.id} />
              <input type="hidden" name="direction" value="down" />
              <button className="a-icon-btn" disabled={i === items.length - 1} aria-label="Move down">
                <i className="fas fa-chevron-down"></i>
              </button>
            </form>
          </div>
          <div className="a-thumb">
            {item.image ? <img src={item.image} alt="" /> : <i className={item.icon ?? "fas fa-file"}></i>}
          </div>
          <Link href={`${base}/${item.id}`} className="a-item-body">
            <strong>{item.title}</strong>
            {item.subtitle && <span>{item.subtitle}</span>}
            {(item.badges?.length || item.published === false) && (
              <span className="a-badges">
                {item.published === false && <em className="a-pill a-pill-muted">Hidden</em>}
                {item.badges?.map((b) => (
                  <em className="a-pill" key={b}>
                    {b}
                  </em>
                ))}
              </span>
            )}
          </Link>
          <div className="a-actions">
            {item.published !== undefined && (
              <form action={togglePublished}>
                <input type="hidden" name="_table" value={table} />
                <input type="hidden" name="_id" value={item.id} />
                <input type="hidden" name="published" value={String(item.published)} />
                <button className="a-icon-btn" title={item.published ? "Hide from site" : "Show on site"}>
                  <i className={item.published ? "fas fa-eye" : "fas fa-eye-slash"}></i>
                </button>
              </form>
            )}
            <Link href={`${base}/${item.id}`} className="a-icon-btn" title="Edit">
              <i className="fas fa-pen"></i>
            </Link>
            <ConfirmButton
              action={deleteRow}
              fields={{ _table: table, _id: item.id }}
              message={`Delete "${item.title}"? This can't be undone.`}
              className="a-icon-btn a-icon-danger"
            >
              <i className="fas fa-trash"></i>
            </ConfirmButton>
          </div>
        </li>
      ))}
    </ul>
  );
}
