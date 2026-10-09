export type Profile = {
  name: string;
  greeting: string;
  roles: string[];
  hero_description: string;
  about_title: string;
  about_text: string;
  avatar_url: string | null;
  about_image_url: string | null;
  resume_url: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  internships_count: number;
  /** Overrides the computed project count shown in the About stats. */
  projects_count: number | null;
  projects_subtitle: string;
  contact_subtitle: string;
};

export type SkillCategory = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  skills: string[];
  sort_order: number;
};

export type Project = {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  tag: string;
  tech: string[];
  github_url: string | null;
  live_url: string | null;
  featured: boolean;
  published: boolean;
  sort_order: number;
};

export type Experience = {
  id: string;
  kind: "work" | "education";
  title: string;
  organization: string;
  date_range: string;
  description: string;
  published: boolean;
  sort_order: number;
};

export type Certification = {
  id: string;
  title: string;
  issuer: string;
  image_url: string | null;
  credential_url: string | null;
  published: boolean;
  sort_order: number;
};

export type Message = {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  read: boolean;
  created_at: string;
};

export type PortfolioData = {
  profile: Profile;
  skills: SkillCategory[];
  projects: Project[];
  experiences: Experience[];
  certifications: Certification[];
};
