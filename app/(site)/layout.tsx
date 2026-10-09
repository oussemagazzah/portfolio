import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { getPortfolio } from "@/lib/data";
import "./site.css";

const SITE_URL = "https://oussemagazzeh.github.io";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getPortfolio();
  const title = `${profile.name} | ${profile.roles[0] ?? "Portfolio"}`;
  const description = profile.hero_description;
  const image = profile.avatar_url ?? "/assets/profile-image.png";

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL),
    title,
    description,
    openGraph: { type: "website", title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    icons: {
      icon: [
        { url: "/assets/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/assets/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/assets/favicon/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: "/assets/favicon/apple-touch-icon.png",
    },
    manifest: "/assets/favicon/site.webmanifest",
  };
}

// Applies the saved theme before paint to avoid a light/dark flash.
const themeScript = `try{document.documentElement.setAttribute("data-theme",localStorage.getItem("theme")||"dark")}catch(e){document.documentElement.setAttribute("data-theme","dark")}`;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link
          rel="stylesheet"
          href="https://use.fontawesome.com/releases/v5.15.4/css/all.css"
          integrity="sha384-DyZ88mC6Up2uqS4h/KRgHuoeGwBcD4Ng9SiP4dIRy0EXTlnuz47vAwmeGwVChigm"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
