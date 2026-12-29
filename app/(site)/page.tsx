import { getPublicCv } from "@/lib/cv-data";
import { getPortfolio } from "@/lib/data";
import Effects from "@/components/site/Effects";
import PixelFx from "@/components/site/pixel/PixelFx";
import Navbar from "@/components/site/Navbar";
import {
  About,
  Certifications,
  Contact,
  ExperienceTimeline,
  Footer,
  Hero,
  Projects,
  Skills,
} from "@/components/site/Sections";

// Statically rendered; admin edits call revalidatePath("/") for instant updates.
export const revalidate = 3600;

export default async function Home() {
  const [{ profile, skills, projects, experiences, certifications }, cv] = await Promise.all([
    getPortfolio(),
    getPublicCv(),
  ]);
  const resumeUrl = cv?.settings.useAsResume ? "/cv" : profile.resume_url;

  return (
    <>
      <canvas id="particles-canvas"></canvas>
      <div id="scroll-progress"></div>
      <Navbar name={profile.name} resumeUrl={resumeUrl} />
      <Hero profile={profile} />
      <About profile={profile} projectCount={projects.length} certCount={certifications.length} />
      <Skills skills={skills} />
      <Projects projects={projects} subtitle={profile.projects_subtitle} githubUrl={profile.github_url} />
      <ExperienceTimeline experiences={experiences} />
      <Certifications certifications={certifications} />
      <Contact profile={profile} />
      <Footer profile={profile} />
      <button id="back-to-top" aria-label="Back to top">
        <i className="fas fa-arrow-up"></i>
      </button>
      <Effects />
      <PixelFx />
    </>
  );
}
