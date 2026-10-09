"use client";

import { useEffect } from "react";
import type { CvPaper } from "@/lib/cv";

/** Toolbar above a printable CV. Browsers' "Save as PDF" produces the PDF file. */
export default function PrintControls({
  auto,
  fileName,
  back,
  paper,
}: {
  auto?: boolean;
  fileName: string;
  back: string;
  paper: CvPaper;
}) {
  useEffect(() => {
    const previous = document.title;
    document.title = fileName; // becomes the default PDF file name
    if (auto) document.fonts.ready.then(() => setTimeout(() => window.print(), 300));
    return () => {
      document.title = previous;
    };
  }, [auto, fileName]);

  return (
    <div className="cv-print-bar cv-print-hide">
      <a href={back}>← Back</a>
      <span>Choose &ldquo;Save as PDF&rdquo; · Paper {paper === "letter" ? "Letter" : "A4"} · Margins: Default · Turn off headers and footers</span>
      <button onClick={() => window.print()}>Download PDF</button>
    </div>
  );
}
