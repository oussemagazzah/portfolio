// Describes which form fields each admin-managed table accepts and how to parse them.
export type FieldKind = "text" | "textOrNull" | "url" | "list" | "bool" | "int" | "intOrNull" | "kind";

export const tables = {
  projects: {
    path: "/admin/projects",
    fields: {
      title: "text",
      description: "text",
      image_url: "url",
      tag: "text",
      tech: "list",
      github_url: "url",
      live_url: "url",
      featured: "bool",
      published: "bool",
    },
  },
  experiences: {
    path: "/admin/experience",
    fields: {
      kind: "kind",
      title: "text",
      organization: "text",
      date_range: "text",
      description: "text",
      published: "bool",
    },
  },
  certifications: {
    path: "/admin/certifications",
    fields: {
      title: "text",
      issuer: "text",
      image_url: "url",
      credential_url: "url",
      published: "bool",
    },
  },
  skill_categories: {
    path: "/admin/skills",
    fields: {
      title: "text",
      subtitle: "text",
      icon: "text",
      skills: "list",
    },
  },
} as const satisfies Record<string, { path: string; fields: Record<string, FieldKind> }>;

export type TableName = keyof typeof tables;

export const profileFields = {
  name: "text",
  greeting: "text",
  roles: "list",
  hero_description: "text",
  about_title: "text",
  about_text: "text",
  avatar_url: "url",
  about_image_url: "url",
  resume_url: "url",
  email: "textOrNull",
  phone: "textOrNull",
  location: "textOrNull",
  github_url: "url",
  linkedin_url: "url",
  facebook_url: "url",
  twitter_url: "url",
  internships_count: "int",
  projects_count: "intOrNull",
  projects_subtitle: "text",
  contact_subtitle: "text",
} as const satisfies Record<string, FieldKind>;

export function isTableName(name: string): name is TableName {
  return Object.prototype.hasOwnProperty.call(tables, name);
}

/** Converts submitted form data into a row object, validating each field. */
export function parseFields(fields: Record<string, FieldKind>, form: FormData): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [name, kind] of Object.entries(fields)) {
    const raw = form.get(name);
    const str = typeof raw === "string" ? raw.trim() : "";
    switch (kind) {
      case "text":
        row[name] = str;
        break;
      case "textOrNull":
        row[name] = str || null;
        break;
      case "url":
        if (str && !/^(https?:\/\/|\/|mailto:)/i.test(str)) {
          throw new Error(`"${name}" must be a full URL (https://…) or a site path (/assets/…).`);
        }
        row[name] = str || null;
        break;
      case "list": {
        let items: unknown = [];
        try {
          items = str ? JSON.parse(str) : [];
        } catch {
          items = str.split(",");
        }
        row[name] = (Array.isArray(items) ? items : [])
          .map((s) => String(s).trim())
          .filter(Boolean);
        break;
      }
      case "bool":
        row[name] = raw === "on" || raw === "true";
        break;
      case "int":
        row[name] = Number.parseInt(str || "0", 10) || 0;
        break;
      case "intOrNull":
        row[name] = str === "" ? null : Number.parseInt(str, 10) || 0;
        break;
      case "kind":
        row[name] = str === "education" ? "education" : "work";
        break;
    }
  }
  return row;
}
