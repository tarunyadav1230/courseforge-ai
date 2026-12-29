import type {
  ChapterContentData,
  CourseOutlineData,
} from "@/db/schema";

interface ExportableChapter {
  chapterIndex: number;
  title: string;
  summary: string;
  durationMinutes: number;
  contentJson: ChapterContentData | null;
}

export async function exportCourseToPdf(params: {
  title: string;
  description: string;
  category: string;
  difficulty: string;
  duration: string;
  outline: CourseOutlineData;
  chapters: ExportableChapter[];
}): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const addWrapped = (
    text: string,
    fontSize: number,
    options?: { bold?: boolean; color?: [number, number, number]; gap?: number },
  ) => {
    doc.setFont("helvetica", options?.bold ? "bold" : "normal");
    doc.setFontSize(fontSize);
    if (options?.color) {
      doc.setTextColor(...options.color);
    } else {
      doc.setTextColor(30, 41, 59);
    }
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    const lineHeight = fontSize * 1.45;
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, margin, y);
      y += lineHeight;
    }
    y += options?.gap ?? 6;
  };

  addWrapped("COURSEFORGE AI — STUDY GUIDE", 9, {
    bold: true,
    color: [79, 70, 229],
    gap: 6,
  });
  addWrapped(params.title, 22, { bold: true, color: [15, 23, 42], gap: 8 });
  addWrapped(
    `${params.category}  •  ${params.difficulty.toUpperCase()}  •  ${params.duration}`,
    10,
    { color: [100, 116, 139], gap: 10 },
  );
  addWrapped(params.description, 11, { gap: 14 });

  if (params.outline.prerequisites.length > 0) {
    addWrapped("Prerequisites", 12, { bold: true, gap: 4 });
    for (const prereq of params.outline.prerequisites) {
      addWrapped(`• ${prereq}`, 10, { gap: 2 });
    }
    y += 10;
  }

  for (const chapter of params.chapters) {
    ensureSpace(48);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;

    addWrapped(
      `Chapter ${chapter.chapterIndex + 1}: ${chapter.title}`,
      15,
      { bold: true, color: [15, 23, 42], gap: 4 },
    );
    addWrapped(`${chapter.durationMinutes} min  —  ${chapter.summary}`, 10, {
      color: [100, 116, 139],
      gap: 8,
    });

    if (chapter.contentJson) {
      addWrapped(chapter.contentJson.overview, 10.5, { gap: 8 });

      for (const section of chapter.contentJson.sections) {
        addWrapped(section.heading, 12, { bold: true, gap: 3 });
        addWrapped(section.explanation, 10.5, { gap: 4 });
        if (section.keyPoints.length > 0) {
          for (const pt of section.keyPoints) {
            addWrapped(`• ${pt}`, 10, { gap: 2 });
          }
          y += 4;
        }
        if (section.codeExample) {
          ensureSpace(36);
          doc.setFont("courier", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(51, 65, 85);
          const codeLines = doc.splitTextToSize(
            section.codeExample,
            maxWidth - 16,
          ) as string[];
          for (const line of codeLines) {
            ensureSpace(12);
            doc.text(line, margin + 8, y);
            y += 11.5;
          }
          y += 6;
        }
      }

      if (chapter.contentJson.practicePrompt) {
        addWrapped("Hands-on Practice", 11, {
          bold: true,
          color: [79, 70, 229],
          gap: 3,
        });
        addWrapped(chapter.contentJson.practicePrompt, 10, { gap: 8 });
      }
    }
  }

  const filename = `${params.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-study-guide.pdf`;
  doc.save(filename);
}
