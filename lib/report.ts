import { CATEGORY_LABELS, type CategoryId } from "@/lib/catalog";
import { averageMs, everMastered, recentScore, trialsForStage } from "@/lib/mastery";
import type { DB } from "@/lib/types";

const STAGE_NAMES = ["Exchange", "Distance", "Choosing", "Sentences", "Answers", "Comments"];

function ascii(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, "?");
}

export function reportLines(db: DB): string[] {
  const lines = [
    "SymbolComm progress",
    "Communication and learning tool",
    "Not a medical device. Not medical advice.",
    "",
    `Level: ${db.settings.difficulty}`,
    `Language: ${db.settings.language}`,
    `Messages spoken: ${db.progress.spoken}`,
    "",
    "Stages (mastered at 80% over 5 tries)",
  ];
  for (let stage = 1; stage <= 6; stage += 1) {
    const trials = trialsForStage(db.progress.trials, stage);
    const recent = recentScore(trials);
    const avg = averageMs(trials);
    lines.push(
      `${stage}. ${STAGE_NAMES[stage - 1]}: ${everMastered(trials) ? "mastered" : "not yet"}; recent ${recent.correct}/${recent.total || 0}; tries ${trials.length}; avg ${avg ?? "-"} ms`,
    );
  }
  lines.push("", "Most used symbols");
  const top = Object.entries(db.progress.usage)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
  if (top.length === 0) lines.push("None yet");
  for (const [id, count] of top) lines.push(`${id}: ${count}`);
  lines.push("", "Recent days");
  const days = Object.keys(db.progress.days).sort().slice(-14);
  if (days.length === 0) lines.push("None yet");
  for (const day of days) {
    const stat = db.progress.days[day];
    lines.push(`${day}: spoken ${stat.spoken}, tries ${stat.tries}, correct ${stat.correct}`);
  }
  lines.push("", `Custom symbols: ${db.custom.length}`);
  return lines.map(ascii);
}

export function downloadText(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadPdf(lines: string[]): void {
  const pages: string[][] = [];
  let page: string[] = [];
  lines.forEach((line) => {
    page.push(line);
    if (page.length === 46) {
      pages.push(page);
      page = [];
    }
  });
  if (page.length) pages.push(page);
  if (pages.length === 0) pages.push(["SymbolComm"]);

  const objects: string[] = [];
  const pageIds: number[] = [];
  objects.push("");
  let nextId = 3;
  const fontId = 3 + pages.length * 2;
  pages.forEach((rows) => {
    const contentId = nextId;
    const pageId = nextId + 1;
    nextId += 2;
    pageIds.push(pageId);
    const commands = ["BT", "/F1 11 Tf", "50 760 Td", "14 TL"];
    rows.forEach((row, index) => {
      const text = row.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      commands.push(index === 0 ? `(${text}) Tj` : `T* (${text}) Tj`);
    });
    commands.push("ET");
    const stream = commands.join("\n");
    objects[contentId] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`;
  });
  objects[1] = `<< /Type /Catalog /Pages 2 0 R >>`;
  objects[2] = `<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`;
  objects[fontId] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`;

  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (let id = 1; id <= fontId; id += 1) {
    offsets[id] = body.length;
    body += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = body.length;
  body += `xref\n0 ${fontId + 1}\n`;
  body += "0000000000 65535 f \n";
  for (let id = 1; id <= fontId; id += 1) {
    body += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer << /Size ${fontId + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  downloadText("symbolcomm-progress.pdf", body, "application/pdf");
}

export function categoryName(id: CategoryId, lang: "en" | "es"): string {
  return CATEGORY_LABELS[id][lang];
}
