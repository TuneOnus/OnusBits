const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Piece = { text: string; x: number; y: number; size: number };

/** Puts a PDF's loose pieces of text back into lines, headings and lists. */
export function piecesToHtml(pages: Piece[][]) {
  const lines: { text: string; size: number }[] = [];
  for (const pieces of pages) {
    let y = NaN;
    for (const p of pieces) {
      if (!p.text.trim() && !p.text) continue;
      const line = lines.at(-1);
      if (line && Math.abs(p.y - y) < p.size * 0.5) line.text += p.text;
      else lines.push({ text: p.text, size: p.size });
      y = p.y;
    }
  }
  const sizes = lines.map((l) => l.size).sort((a, b) => a - b);
  const normal = sizes[Math.floor(sizes.length / 2)] ?? 10;
  const out: string[] = [];
  let list: string[] = [];
  const closeList = () => {
    if (list.length) out.push(`<ul>${list.map((t) => `<li><p>${t}</p></li>`).join("")}</ul>`);
    list = [];
  };
  for (const { text, size } of lines) {
    const t = text.replace(/\s+/g, " ").trim();
    if (!t) continue;
    const bullet = /^[•●▪◦‣·–-]\s*/u;
    if (bullet.test(t) && t.replace(bullet, "")) list.push(escape(t.replace(bullet, "")));
    // A line that starts small right after a point carries that point on.
    else if (list.length && /^[\p{Ll}\d(]/u.test(t)) list[list.length - 1] += ` ${escape(t)}`;
    else {
      closeList();
      const tag = size > normal * 1.5 ? "h1" : size > normal * 1.12 || (t === t.toUpperCase() && /\p{Lu}{4}/u.test(t) && t.length < 40) ? "h2" : "p";
      out.push(`<${tag}>${escape(t)}</${tag}>`);
    }
  }
  closeList();
  return out.join("");
}

/** Reads a PDF or Word file inside the browser. The file itself is never sent anywhere. */
export async function importFile(file: File): Promise<string> {
  if (file.size > 10_000_000) throw new Error("That file is bigger than 10 MB.");
  const data = await file.arrayBuffer();
  let html = "";
  if (/\.docx$/i.test(file.name)) {
    const mammoth = await import("mammoth");
    html = (await mammoth.convertToHtml({ arrayBuffer: data })).value;
  } else if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const doc = await pdf.getDocument({ data }).promise;
    const pages: Piece[][] = [];
    for (let n = 1; n <= Math.min(doc.numPages, 10); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      pages.push(items.flatMap((i) => ("str" in i ? [{ text: i.str, x: i.transform[4], y: i.transform[5], size: Math.hypot(i.transform[2], i.transform[3]) || 10 }] : [])));
    }
    html = piecesToHtml(pages);
  } else throw new Error("Choose a PDF or a Word (.docx) file.");
  if (html.replace(/<[^>]+>/g, "").trim().length < 40) throw new Error("No text was found in it. A scanned PDF is only a picture; use the Word file or start from scratch.");
  return html;
}
